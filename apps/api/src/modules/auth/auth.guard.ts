import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthUserDto, PermissionCode } from '@restaurant-hub/shared';
import { AUTH_CONFIG, AUTH_COOKIE, type AuthConfig } from './auth.config.js';
import {
  type AuthenticatedRequest,
  IS_PUBLIC,
  KEEP_BODY_EMPLOYEE,
  ROUTE_PERMISSION,
  WRITE_PERMISSION,
} from './auth.decorators.js';
import { readCookie, verifyAuthToken } from './auth-token.js';
import { AuthService } from './auth.service.js';

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Guard toàn cục: mọi route cần đăng nhập (trừ `@Public()`), route ghi cần
 * quyền khai báo bằng `@WritePermission` / `@RequirePermission`.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') return true;
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets))
      return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = await this.authenticate(request);
    if (!user) throw new UnauthorizedException('Bạn cần đăng nhập');

    const required = this.requiredPermission(context, request.method);
    if (required && !user.permissions.includes(required)) {
      throw new ForbiddenException('Bạn không có quyền thực hiện thao tác này');
    }

    request.user = user;
    const keepBodyEmployee = this.reflector.getAllAndOverride<boolean>(
      KEEP_BODY_EMPLOYEE,
      targets,
    );
    if (
      !READ_METHODS.has(request.method) &&
      !keepBodyEmployee &&
      isPlainObject(request.body)
    ) {
      // Người thao tác luôn là người đăng nhập, không tin employeeId từ client.
      request.body = { ...request.body, employeeId: user.id };
    }
    return true;
  }

  private async authenticate(
    request: AuthenticatedRequest,
  ): Promise<AuthUserDto | null> {
    const header = request.headers.cookie;
    const token = readCookie(
      Array.isArray(header) ? header.join('; ') : header,
      AUTH_COOKIE,
    );
    if (!token) return null;
    const payload = verifyAuthToken(token, this.config.secret);
    return payload ? this.auth.findActiveUser(payload.sub, payload.ver) : null;
  }

  private requiredPermission(
    context: ExecutionContext,
    method: string,
  ): PermissionCode | undefined {
    const routePermission = this.reflector.get<PermissionCode | undefined>(
      ROUTE_PERMISSION,
      context.getHandler(),
    );
    if (routePermission) return routePermission;
    if (READ_METHODS.has(method)) return undefined;
    return this.reflector.get<PermissionCode | undefined>(
      WRITE_PERMISSION,
      context.getClass(),
    );
  }
}
