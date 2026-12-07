"use client";

import type { AuthUserDto, BranchDto, EmployeeDto } from "@restaurant-hub/shared";
import { useRouter } from "next/navigation";
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useApiList } from "@/hooks/use-api";
import { ApiError, apiFetch, apiSend, qs } from "@/lib/api-client";
import { getServerSession, getSession, subscribeSession, updateSession } from "@/lib/session-store";
import { can } from "./nav";

type AuthState =
  | { status: "loading" }
  | { status: "authenticated"; user: AuthUserDto }
  | { status: "error"; message: string };

interface SessionContextValue {
  /** Nhân viên đang đăng nhập; `null` khi đang kiểm tra phiên. */
  user: AuthUserDto | null;
  /** Bí danh của `user` cho các trang cũ (người thao tác = người đăng nhập). */
  employee: AuthUserDto | null;
  branches: BranchDto[];
  /** Nhân viên của chi nhánh đang xem (chỉ tải khi có quyền quản lý nhân sự). */
  employees: EmployeeDto[];
  branch: BranchDto | null;
  canSwitchBranch: boolean;
  /** Lỗi khi tải phiên hoặc chi nhánh (thường là API chưa chạy). */
  error: string | null;
  setBranch: (id: number) => void;
  logout: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

function useAuth(): AuthState {
  const router = useRouter();
  const [state, setState] = useState<AuthState>({ status: "loading" });
  useEffect(() => {
    let cancelled = false;
    apiFetch<AuthUserDto>("/auth/me")
      .then((user) => {
        if (!cancelled) setState({ status: "authenticated", user });
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 401) {
          const next = `${window.location.pathname}${window.location.search}`;
          router.replace(`/login?next=${encodeURIComponent(next)}`);
          return;
        }
        setState({ status: "error", message: e instanceof Error ? e.message : "Lỗi không xác định" });
      });
    return () => {
      cancelled = true;
    };
  }, [router]);
  return state;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const auth = useAuth();
  const user = auth.status === "authenticated" ? auth.user : null;
  const session = useSyncExternalStore(subscribeSession, getSession, getServerSession);
  const canSwitchBranch = can(user, "branch.manage");

  const branches = useApiList<BranchDto>(user ? "/branches?limit=50" : null);
  // Người không quản lý chi nhánh luôn làm việc ở chi nhánh của mình.
  const preferredId = canSwitchBranch ? (session.branchId ?? user?.branchId) : user?.branchId;
  const branch =
    branches.items.find((b) => b.id === preferredId) ?? branches.items.find((b) => b.id === user?.branchId) ?? null;

  const employees = useApiList<EmployeeDto>(
    branch && can(user, "employee.manage") ? `/employees${qs({ branchId: branch.id, limit: 200 })}` : null,
  );
  const activeEmployees = useMemo(() => employees.items.filter((e) => e.status === "ACTIVE"), [employees.items]);

  const value: SessionContextValue = {
    user,
    employee: user,
    branches: branches.items,
    employees: activeEmployees,
    branch,
    canSwitchBranch,
    error: auth.status === "error" ? auth.message : branches.error,
    setBranch: (id) => updateSession({ branchId: id }),
    logout: async () => {
      await apiSend("POST", "/auth/logout").catch(() => null);
      router.replace("/login");
    },
  };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside SessionProvider");
  return ctx;
}
