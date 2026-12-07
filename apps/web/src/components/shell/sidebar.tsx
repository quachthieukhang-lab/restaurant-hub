"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/components/ui/cn";
import { homeFor, isActive, visibleGroups } from "./nav";
import { useSession } from "./session-context";

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user } = useSession();
  const groups = visibleGroups(user);

  return (
    <nav className="flex h-full flex-col bg-espresso px-4 py-6 text-cream" aria-label="Điều hướng chính">
      <Link href={user ? homeFor(user) : "/"} onClick={onNavigate} className="mb-8 block px-3">
        <span className="font-display text-2xl font-semibold italic text-cream">Saffron House</span>
        <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.3em] text-latte">Restaurant Hub</span>
      </Link>

      <div className="flex-1 space-y-7 overflow-y-auto">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.25em] text-latte">{group.title}</p>
            <ul className="space-y-0.5">
              {group.items.map(({ href, label, icon: Icon }) => {
                const active = isActive(pathname, href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                        active ? "bg-cream font-semibold text-espresso shadow-sm" : "text-cream/90 hover:bg-cream/10 hover:text-cream",
                      )}
                    >
                      <Icon className={cn("size-[18px]", active ? "text-cocoa" : "text-latte")} strokeWidth={1.6} />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {user && (
        <p className="mt-6 px-3 text-xs leading-relaxed text-latte">
          Đăng nhập với vai trò <span className="font-semibold text-cream">{user.roleName}</span>
        </p>
      )}
    </nav>
  );
}
