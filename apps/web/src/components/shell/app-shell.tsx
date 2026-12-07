"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { ToastProvider } from "@/components/ui/toast";
import { ErrorState, Loading } from "@/components/ui/states";
import { FetchGate } from "@/hooks/use-api";
import { canOpen, homeFor, navItemFor } from "./nav";
import { SessionProvider, useSession } from "./session-context";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

function NoAccess({ home }: { home: string }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-line bg-white px-6 py-12 text-center shadow-card">
      <p className="font-display text-2xl text-cocoa">Không có quyền truy cập</p>
      <p className="mt-2 text-sm text-muted">Vai trò của bạn không được mở trang này. Liên hệ quản trị nếu cần thêm quyền.</p>
      <Link href={home} className="mt-6 inline-flex h-10 items-center rounded-full bg-cocoa px-5 text-sm font-medium text-cream hover:bg-cocoa-dark">
        Về trang của tôi
      </Link>
    </div>
  );
}

function ShellContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, branch, error } = useSession();

  if (error) return <ErrorState message={`${error}. Kiểm tra API đang chạy ở cổng 4000 (pnpm dev:api).`} />;
  if (!user) return <Loading label="Đang kiểm tra đăng nhập…" />;

  const item = navItemFor(pathname);
  if (item && !canOpen(user, item)) return <NoAccess home={homeFor(user)} />;

  // Dữ liệu trang chờ tới khi xác định được chi nhánh.
  return <FetchGate open={branch !== null}>{children}</FetchGate>;
}

function ShellBody({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
        <Sidebar />
      </aside>
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setMenuOpen(false)}>
          <div className="h-full w-64 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <Sidebar onNavigate={() => setMenuOpen(false)} />
          </div>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setMenuOpen(true)} />
        <main className="flex-1 px-4 py-8 md:px-8">
          <ShellContent>{children}</ShellContent>
        </main>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <SessionProvider>
        <ShellBody>{children}</ShellBody>
      </SessionProvider>
    </ToastProvider>
  );
}
