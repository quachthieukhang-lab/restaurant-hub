import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Nội dung token phiên: `sub` = employee id, `exp` = hạn (giây, epoch),
 * `ver` = session version của nhân viên lúc đăng nhập (đổi mật khẩu thì tăng, token cũ hết hiệu lực).
 */
export interface AuthTokenPayload {
  sub: number;
  exp: number;
  ver: number;
}

function signature(body: string, secret: string): string {
  return createHmac('sha256', secret).update(body).digest('base64url');
}

/** Token dạng `<payload base64url>.<HMAC-SHA256 base64url>`. */
export function signAuthToken(
  payload: AuthTokenPayload,
  secret: string,
): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${body}.${signature(body, secret)}`;
}

function parsePayload(body: string): AuthTokenPayload | null {
  try {
    const value = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf8'),
    ) as Partial<AuthTokenPayload>;
    if (!Number.isInteger(value.sub) || (value.sub as number) <= 0) return null;
    if (typeof value.exp !== 'number') return null;
    if (!Number.isInteger(value.ver) || (value.ver as number) < 0) return null;
    return { sub: value.sub as number, exp: value.exp, ver: value.ver as number };
  } catch {
    return null;
  }
}

/** Trả payload nếu chữ ký đúng và chưa hết hạn, ngược lại `null`. */
export function verifyAuthToken(
  token: string,
  secret: string,
  nowMs: number = Date.now(),
): AuthTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;

  const expected = Buffer.from(signature(body, secret));
  const actual = Buffer.from(sig);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual))
    return null;

  const payload = parsePayload(body);
  if (!payload || payload.exp * 1000 <= nowMs) return null;
  return payload;
}

/** Đọc một cookie từ header `Cookie` (không cần cookie-parser). */
export function readCookie(
  header: string | undefined,
  name: string,
): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    if (part.slice(0, index).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(index + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}
