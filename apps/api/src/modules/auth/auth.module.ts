import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AUTH_CONFIG, loadAuthConfig } from './auth.config.js';
import { AuthController } from './auth.controller.js';
import { AuthGuard } from './auth.guard.js';
import { AuthService } from './auth.service.js';
import { LoginRateLimiter } from './login-rate-limiter.js';

/** Đăng nhập bằng email nhân viên + guard phân quyền toàn cục. */
@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    LoginRateLimiter,
    { provide: AUTH_CONFIG, useFactory: () => loadAuthConfig() },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AuthModule {}
