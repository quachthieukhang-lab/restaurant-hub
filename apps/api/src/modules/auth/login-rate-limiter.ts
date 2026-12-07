import { Injectable } from '@nestjs/common';

const WINDOW_MS = 15 * 60 * 1000;
/** Số mục tối đa giữ trong bộ nhớ; vượt thì bỏ mục cũ nhất. */
const MAX_ENTRIES = 10_000;

interface Window {
  count: number;
  resetAt: number;
}

/**
 * Đếm số lần thử đăng nhập theo khoá trong cửa sổ 15 phút, lưu trong bộ nhớ
 * tiến trình (đủ cho một instance API).
 *
 * Map được sửa tại chỗ: đây là state riêng của limiter, chép cả Map ở mỗi
 * request sẽ thành O(n) và bị lợi dụng để làm chậm API.
 */
@Injectable()
export class LoginRateLimiter {
  private readonly windows = new Map<string, Window>();

  /**
   * Ghi nhận một lần thử. Trả `false` nếu khoá đã vượt `max` trong cửa sổ hiện tại.
   * Gọi trước khi kiểm tra mật khẩu để các request song song không lọt qua.
   */
  hit(key: string, max: number, now: number = Date.now()): boolean {
    const current = this.windows.get(key);
    if (current && current.resetAt > now) {
      if (current.count >= max) return false;
      this.windows.set(key, {
        count: current.count + 1,
        resetAt: current.resetAt,
      });
      return true;
    }
    this.windows.delete(key);
    this.prune(now);
    this.windows.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }

  /** Xoá bộ đếm của khoá (vd đăng nhập thành công). */
  reset(key: string): void {
    this.windows.delete(key);
  }

  get size(): number {
    return this.windows.size;
  }

  private prune(now: number): void {
    if (this.windows.size < MAX_ENTRIES) return;
    for (const [key, window] of this.windows) {
      if (window.resetAt <= now) this.windows.delete(key);
    }
    // Vẫn đầy: bỏ các mục cũ nhất (Map giữ thứ tự chèn).
    for (const key of this.windows.keys()) {
      if (this.windows.size < MAX_ENTRIES) break;
      this.windows.delete(key);
    }
  }
}
