import type { AuthUserDto, PermissionCode } from "@restaurant-hub/shared";
import {
  BookOpenText,
  CalendarClock,
  ChefHat,
  LayoutDashboard,
  LayoutGrid,
  type LucideIcon,
  Package,
  ReceiptText,
  ShoppingBag,
  TicketPercent,
  UserRound,
  UsersRound,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Cần ít nhất một trong các quyền này để thấy và mở trang. */
  anyOf: PermissionCode[];
}

export const DASHBOARD_HREF = "/dashboard";

export const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Tổng quan",
    items: [{ href: DASHBOARD_HREF, label: "Bảng điều khiển", icon: LayoutDashboard, anyOf: ["report.view"] }],
  },
  {
    title: "Vận hành",
    items: [
      { href: "/pos", label: "Bán hàng", icon: ShoppingBag, anyOf: ["order.create"] },
      { href: "/kitchen", label: "Màn hình bếp", icon: ChefHat, anyOf: ["kitchen.operate"] },
      { href: "/tables", label: "Sơ đồ bàn", icon: LayoutGrid, anyOf: ["order.create", "reservation.manage"] },
      { href: "/reservations", label: "Đặt bàn", icon: CalendarClock, anyOf: ["reservation.manage"] },
      { href: "/orders", label: "Đơn hàng", icon: ReceiptText, anyOf: ["order.create", "payment.collect", "report.view"] },
    ],
  },
  {
    title: "Quản lý",
    items: [
      { href: "/menu", label: "Thực đơn", icon: BookOpenText, anyOf: ["menu.manage"] },
      { href: "/inventory", label: "Kho & nhập hàng", icon: Package, anyOf: ["inventory.manage"] },
      { href: "/promotions", label: "Khuyến mãi", icon: TicketPercent, anyOf: ["promotion.manage"] },
      { href: "/customers", label: "Khách hàng", icon: UserRound, anyOf: ["reservation.manage"] },
      { href: "/staff", label: "Nhân sự", icon: UsersRound, anyOf: ["employee.manage"] },
    ],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

export function can(user: AuthUserDto | null, permission: PermissionCode): boolean {
  return !!user?.permissions.includes(permission);
}

export function canOpen(user: AuthUserDto | null, item: NavItem): boolean {
  return item.anyOf.some((p) => can(user, p));
}

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Mục điều hướng ứng với đường dẫn hiện tại (nếu là trang nội bộ đã biết). */
export function navItemFor(pathname: string): NavItem | undefined {
  return ALL_ITEMS.find((item) => isActive(pathname, item.href));
}

/** Trang đầu tiên người dùng được mở, dùng sau khi đăng nhập. */
export function homeFor(user: AuthUserDto): string {
  return ALL_ITEMS.find((item) => canOpen(user, item))?.href ?? DASHBOARD_HREF;
}

export function visibleGroups(user: AuthUserDto | null): { title: string; items: NavItem[] }[] {
  return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((item) => canOpen(user, item)) })).filter(
    (g) => g.items.length > 0,
  );
}
