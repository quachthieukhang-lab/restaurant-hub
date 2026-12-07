"use client";

import type { PaginationMeta } from "@restaurant-hub/shared";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, apiList } from "@/lib/api-client";

/**
 * Cổng tải dữ liệu: khi đóng, mọi useApi bên trong hoãn gọi API và báo `loading`.
 * AppShell đóng cổng tới khi chọn xong chi nhánh, để trang vẫn render được
 * (prerender / instant navigation) mà không gọi API thiếu `branchId`.
 */
const FetchGateContext = createContext(true);

export function FetchGate({ open, children }: { open: boolean; children: ReactNode }) {
  return <FetchGateContext.Provider value={open}>{children}</FetchGateContext.Provider>;
}

interface Loaded<T> {
  path: string;
  data: T | null;
  meta?: PaginationMeta;
  error: string | null;
}

type Loader<T> = (path: string) => Promise<{ data: T; meta?: PaginationMeta }>;

function useLoader<T>(requestedPath: string | null, load: Loader<T>, refreshMs?: number) {
  const gateOpen = useContext(FetchGateContext);
  const path = gateOpen ? requestedPath : null;
  const [loaded, setLoaded] = useState<Loaded<T> | null>(null);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    load(path)
      .then(({ data, meta }) => {
        if (!cancelled) setLoaded({ path, data, meta, error: null });
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        const error = e instanceof Error ? e.message : "Lỗi không xác định";
        // Giữ dữ liệu cũ của cùng path khi làm mới thất bại.
        setLoaded((prev) => ({ path, data: prev?.path === path ? prev.data : null, meta: prev?.meta, error }));
      });
    return () => {
      cancelled = true;
    };
  }, [path, version, load]);

  useEffect(() => {
    if (!refreshMs || !path) return;
    const timer = setInterval(reload, refreshMs);
    return () => clearInterval(timer);
  }, [refreshMs, path, reload]);

  // Không trả dữ liệu của path cũ sau khi path đổi.
  const current = loaded && loaded.path === path ? loaded : null;
  return {
    data: current?.data ?? null,
    meta: current?.meta,
    error: current?.error ?? null,
    // Đang chờ cổng mở cũng tính là đang tải.
    loading: requestedPath !== null && current === null,
    reload,
  };
}

const loadOne = async (path: string) => ({ data: await apiFetch<unknown>(path) });
const loadList = async (path: string) => {
  const { items, meta } = await apiList<unknown>(path);
  return { data: items, meta };
};

/** GET một object. `path = null` để tạm chưa tải. */
export function useApi<T>(path: string | null, refreshMs?: number) {
  return useLoader<T>(path, loadOne as Loader<T>, refreshMs);
}

/** GET danh sách (kèm meta phân trang). */
export function useApiList<T>(path: string | null, refreshMs?: number) {
  const result = useLoader<T[]>(path, loadList as Loader<T[]>, refreshMs);
  return { ...result, items: result.data ?? [] };
}
