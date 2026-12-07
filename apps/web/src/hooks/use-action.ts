"use client";

import { useCallback, useState } from "react";
import { useToast } from "@/components/ui/toast";

/** Chạy một thao tác ghi, hiện toast lỗi/thành công. Trả về kết quả hoặc undefined khi lỗi. */
export function useAction() {
  const toast = useToast();
  const [pending, setPending] = useState(false);

  const run = useCallback(
    async <T,>(fn: () => Promise<T>, success?: string): Promise<T | undefined> => {
      setPending(true);
      try {
        const result = await fn();
        if (success) toast("success", success);
        return result;
      } catch (e) {
        toast("error", e instanceof Error ? e.message : "Thao tác thất bại");
        return undefined;
      } finally {
        setPending(false);
      }
    },
    [toast],
  );

  return { run, pending };
}
