"use client";

import { LogOut, Menu, Store } from "lucide-react";
import { useState } from "react";
import { useSession } from "./session-context";

const PICKER =
  "cursor-pointer rounded-full border border-line bg-white py-2 pl-9 pr-4 text-sm text-espresso hover:border-latte focus:border-caramel focus:outline-none";

function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return (parts.at(-1)?.[0] ?? "?").toUpperCase();
}

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user, branches, branch, canSwitchBranch, setBranch, logout } = useSession();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await logout();
  };

  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-cream/85 px-4 py-3 backdrop-blur md:px-8">
      <button type="button" onClick={onMenu} className="rounded-full p-2 text-cocoa hover:bg-sand lg:hidden" aria-label="Mở menu">
        <Menu className="size-5" />
      </button>

      <div className="ml-auto flex flex-wrap items-center justify-end gap-3">
        {canSwitchBranch ? (
          <label className="relative">
            <span className="sr-only">Chi nhánh</span>
            <Store className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-caramel-ink" />
            <select className={PICKER} value={branch?.id ?? ""} onChange={(e) => setBranch(Number(e.target.value))}>
              {!branch && <option value="">Chi nhánh…</option>}
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          branch && (
            <span className="flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm text-espresso">
              <Store className="size-4 text-caramel-ink" />
              {branch.name}
            </span>
          )
        )}

        {user && (
          <div className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-1.5">
            <span
              className="flex size-8 items-center justify-center rounded-full bg-cocoa font-display text-sm text-cream"
              aria-hidden
            >
              {initials(user.fullName)}
            </span>
            <span className="hidden flex-col pr-1 leading-tight sm:flex">
              <span className="text-sm font-medium text-espresso">{user.fullName}</span>
              <span className="text-[11px] text-muted">{user.roleName}</span>
            </span>
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="rounded-full p-2 text-muted transition-colors hover:bg-sand hover:text-cocoa disabled:opacity-50"
              aria-label="Đăng xuất"
              title="Đăng xuất"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
