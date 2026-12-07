"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Thời điểm hiện tại (ms), làm tròn xuống theo `intervalMs` và cập nhật mỗi chu kỳ.
 * Trả về 0 khi render trên server: giờ hệ thống không được đọc lúc prerender
 * (cacheComponents) và tránh lệch hydration. Nơi dùng coi 0 là "chưa biết giờ".
 */
export function useNow(intervalMs = 30_000): number {
  const subscribe = useCallback(
    (onTick: () => void) => {
      const timer = setInterval(onTick, intervalMs);
      return () => clearInterval(timer);
    },
    [intervalMs],
  );
  // Làm tròn để snapshot ổn định giữa các lần gọi trong cùng một chu kỳ.
  const getSnapshot = () => Math.floor(Date.now() / intervalMs) * intervalMs;
  return useSyncExternalStore(subscribe, getSnapshot, () => 0);
}
