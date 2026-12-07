import type { NextFunction, Request, Response } from 'express';
import { fail } from './api-response.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const JSON_TYPE = 'application/json';

/**
 * Chống CSRF cho cookie phiên (SameSite=Lax không chặn được trang khác cùng
 * site, vd cổng localhost khác hoặc subdomain anh em):
 * - request ghi có header Origin thì Origin phải nằm trong danh sách web được phép;
 * - request ghi có body thì body phải là JSON (form HTML chỉ gửi được
 *   urlencoded / multipart / text, không gửi được JSON nếu không qua CORS).
 * Request không có Origin (curl, test, server-to-server) vẫn đi tiếp và
 * phải tự có cookie hợp lệ.
 */
export function sameOriginWrites(allowedOrigins: readonly string[]) {
  const allowed = new Set(allowedOrigins);
  return (request: Request, response: Response, next: NextFunction): void => {
    if (SAFE_METHODS.has(request.method)) return next();

    const origin = request.headers.origin;
    if (origin && !allowed.has(origin)) {
      response.status(403).json(fail('Origin không được phép'));
      return;
    }

    const contentType = request.headers['content-type'];
    if (contentType && !contentType.toLowerCase().startsWith(JSON_TYPE)) {
      response.status(415).json(fail('API chỉ nhận dữ liệu JSON'));
      return;
    }
    next();
  };
}
