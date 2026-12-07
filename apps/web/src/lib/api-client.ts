import type { ApiResponse, PaginationMeta } from "@restaurant-hub/shared";

const DEFAULT_API_URL = "http://localhost:4000/api";

/** Server dùng API_URL (mạng nội bộ), browser dùng NEXT_PUBLIC_API_URL. */
function getApiBaseUrl(): string {
  const url =
    typeof window === "undefined"
      ? process.env.API_URL || process.env.NEXT_PUBLIC_API_URL
      : process.env.NEXT_PUBLIC_API_URL;
  return (url || DEFAULT_API_URL).replace(/\/$/, "");
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const UNAUTHORIZED = 401;

/** Phiên hết hạn ở trang nội bộ: đưa về trang đăng nhập, quay lại trang cũ sau khi đăng nhập. */
function redirectToLogin(): void {
  if (typeof window === "undefined" || window.location.pathname === "/login") return;
  const next = `${window.location.pathname}${window.location.search}`;
  // Ngoài component nên không có router; tải lại toàn trang cũng xoá sạch state cũ.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/login?next=${encodeURIComponent(next)}`);
}

async function request<T>(path: string, init?: RequestInit): Promise<ApiResponse<T> | null> {
  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      ...init,
      // Gửi cookie phiên (httpOnly) sang API khác cổng.
      credentials: "include",
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new ApiError("Không kết nối được máy chủ API");
  }
  if (response.status === UNAUTHORIZED && !path.startsWith("/auth/") && !path.startsWith("/public/")) {
    redirectToLogin();
  }
  if (response.status === 204) return null;

  const body = (await response.json().catch(() => null)) as ApiResponse<T> | null;
  if (!response.ok || !body?.success) {
    throw new ApiError(body?.error ?? `Yêu cầu thất bại (${response.status})`, response.status);
  }
  return body;
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const body = await request<T>(path, init);
  if (!body || body.data === null) throw new ApiError("Phản hồi rỗng từ máy chủ");
  return body.data;
}

export async function apiList<T>(path: string): Promise<{ items: T[]; meta?: PaginationMeta }> {
  const body = await request<T[]>(path);
  return { items: body?.data ?? [], meta: body?.meta };
}

type Method = "POST" | "PUT" | "PATCH" | "DELETE";

/** Gửi thay đổi; trả về data (hoặc null với 204). */
export async function apiSend<T = unknown>(method: Method, path: string, body?: unknown): Promise<T | null> {
  const res = await request<T>(path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return res?.data ?? null;
}

/** Ghép query string, bỏ qua giá trị rỗng. */
export function qs(params: Record<string, string | number | boolean | undefined | null>): string {
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "");
  return entries.length ? `?${new URLSearchParams(entries.map(([k, v]) => [k, String(v)]))}` : "";
}
