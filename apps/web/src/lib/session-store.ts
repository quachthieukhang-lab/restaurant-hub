"use client";

/** Chi nhánh đang xem (chỉ người có quyền quản lý chi nhánh mới đổi được), lưu localStorage. */
export interface SessionState {
  branchId: number | null;
}

const KEY = "restaurant-hub.session";
const EMPTY: SessionState = { branchId: null };
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cached: SessionState = EMPTY;

function parse(raw: string | null): SessionState {
  if (!raw) return EMPTY;
  try {
    const value = JSON.parse(raw) as Partial<SessionState>;
    return { branchId: typeof value.branchId === "number" ? value.branchId : null };
  } catch {
    return EMPTY;
  }
}

export function getSession(): SessionState {
  const raw = window.localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parse(raw);
  }
  return cached;
}

export const getServerSession = (): SessionState => EMPTY;

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function updateSession(patch: Partial<SessionState>): void {
  const next = { ...getSession(), ...patch };
  window.localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}
