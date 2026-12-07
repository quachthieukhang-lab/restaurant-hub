import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { ApiResponse, AuthUserDto } from '@restaurant-hub/shared';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { ok } from '../../common/api-response.js';
import {
  AUTH_CONFIG,
  AUTH_COOKIE,
  AUTH_TTL_SECONDS,
  type AuthConfig,
  authCookieOptions,
} from './auth.config.js';
import { CurrentUser, Public } from './auth.decorators.js';
import { signAuthToken } from './auth-token.js';
import { AuthService } from './auth.service.js';
import { LoginRateLimiter } from './login-rate-limiter.js';

const loginSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(200),
});
type LoginInput = z.infer<typeof loginSchema>;

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(200),
    newPassword: z.string().min(8).max(100),
  })
  .refine((b) => b.currentPassword !== b.newPassword, {
    message: 'Mật khẩu mới phải khác mật khẩu hiện tại',
    path: ['newPassword'],
  });
type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

const INVALID_LOGIN = 'Email hoặc mật khẩu không đúng';
/** Mỗi email (trên một IP) được thử 5 lần / 15 phút. */
const MAX_ATTEMPTS_PER_EMAIL = 5;
/** Cả quán thường dùng chung một IP, nên ngưỡng theo IP rộng hơn. */
const MAX_ATTEMPTS_PER_IP = 50;
/** Nhập sai mật khẩu hiện tại khi đổi mật khẩu: 5 lần / 15 phút mỗi tài khoản. */
const MAX_PASSWORD_CHANGE_ATTEMPTS = 5;

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly limiter: LoginRateLimiter,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body({ schema: loginSchema }) body: LoginInput,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ApiResponse<AuthUserDto>> {
    const ip = request.ip ?? 'unknown';
    const emailKey = `email:${body.email.trim().toLowerCase()}|${ip}`;
    const ipKey = `ip:${ip}`;
    // Ghi nhận trước khi so mật khẩu để request song song không vượt ngưỡng.
    const emailAllowed = this.limiter.hit(emailKey, MAX_ATTEMPTS_PER_EMAIL);
    const ipAllowed = this.limiter.hit(ipKey, MAX_ATTEMPTS_PER_IP);
    if (!emailAllowed || !ipAllowed) {
      throw new HttpException(
        'Đăng nhập sai quá nhiều lần, thử lại sau 15 phút',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const session = await this.auth.verifyCredentials(body.email, body.password);
    if (!session) throw new UnauthorizedException(INVALID_LOGIN);
    this.limiter.reset(emailKey);

    this.setSessionCookie(response, session.user.id, session.sessionVersion);
    return ok(session.user);
  }

  /** Đổi mật khẩu của chính mình; các thiết bị khác bị đăng xuất, thiết bị này được cấp phiên mới. */
  @Post('change-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  async changePassword(
    @Body({ schema: changePasswordSchema }) body: ChangePasswordInput,
    @CurrentUser() user: AuthUserDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const key = `change-password:${user.id}`;
    if (!this.limiter.hit(key, MAX_PASSWORD_CHANGE_ATTEMPTS)) {
      throw new HttpException('Nhập sai quá nhiều lần, thử lại sau 15 phút', HttpStatus.TOO_MANY_REQUESTS);
    }
    const version = await this.auth.changePassword(user.id, body.currentPassword, body.newPassword);
    if (version === null) throw new BadRequestException('Mật khẩu hiện tại không đúng');
    this.limiter.reset(key);
    this.setSessionCookie(response, user.id, version);
  }

  /** Đăng xuất khỏi mọi thiết bị, kể cả thiết bị này. */
  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logoutAll(
    @CurrentUser() user: AuthUserDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.auth.revokeAllSessions(user.id);
    response.clearCookie(AUTH_COOKIE, authCookieOptions(this.config));
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@Res({ passthrough: true }) response: Response): void {
    response.clearCookie(AUTH_COOKIE, authCookieOptions(this.config));
  }

  @Get('me')
  me(@CurrentUser() user: AuthUserDto): ApiResponse<AuthUserDto> {
    return ok(user);
  }

  private setSessionCookie(response: Response, userId: number, sessionVersion: number): void {
    const exp = Math.floor(Date.now() / 1000) + AUTH_TTL_SECONDS;
    response.cookie(AUTH_COOKIE, signAuthToken({ sub: userId, exp, ver: sessionVersion }, this.config.secret), {
      ...authCookieOptions(this.config),
      maxAge: AUTH_TTL_SECONDS * 1000,
    });
  }
}
