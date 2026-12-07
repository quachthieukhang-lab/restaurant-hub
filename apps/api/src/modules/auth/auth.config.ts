import type { CookieOptions } from 'express';

export const AUTH_CONFIG = Symbol('AUTH_CONFIG');
export const AUTH_COOKIE = 'rh_session';
/** Một phiên đăng nhập kéo dài một ngày làm việc. */
export const AUTH_TTL_SECONDS = 12 * 60 * 60;
const MIN_SECRET_LENGTH = 32;

export interface AuthConfig {
  secret: string;
  secureCookie: boolean;
}

/** Đọc cấu hình đăng nhập; thiếu AUTH_SECRET thì dừng app ngay lúc khởi động. */
export function loadAuthConfig(
  env: NodeJS.ProcessEnv = process.env,
): AuthConfig {
  const secret = env.AUTH_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `AUTH_SECRET must be set (at least ${MIN_SECRET_LENGTH} characters)`,
    );
  }
  return { secret, secureCookie: env.NODE_ENV === 'production' };
}

export function authCookieOptions(config: AuthConfig): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.secureCookie,
    path: '/',
  };
}
