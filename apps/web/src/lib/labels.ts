export type Tone = "neutral" | "olive" | "amber" | "brick" | "teal" | "cocoa";

interface Label {
  text: string;
  tone: Tone;
}

const label = (text: string, tone: Tone): Label => ({ text, tone });

export const ORDER_STATUS: Record<string, Label> = {
  OPEN: label("Mới mở", "teal"),
  IN_PROGRESS: label("Đang phục vụ", "amber"),
  SERVED: label("Đã lên món", "cocoa"),
  PAID: label("Đã thanh toán", "olive"),
  CANCELLED: label("Đã hủy", "brick"),
};

export const ORDER_TYPE: Record<string, string> = {
  DINE_IN: "Tại bàn",
  TAKEAWAY: "Mang đi",
  DELIVERY: "Giao hàng",
};

export const TABLE_STATUS: Record<string, Label> = {
  AVAILABLE: label("Trống", "olive"),
  OCCUPIED: label("Có khách", "cocoa"),
  RESERVED: label("Đã đặt", "teal"),
  CLEANING: label("Đang dọn", "amber"),
};

export const KITCHEN_STATUS: Record<string, Label> = {
  PENDING: label("Chưa gửi", "neutral"),
  SENT: label("Chờ làm", "teal"),
  PREPARING: label("Đang làm", "amber"),
  READY: label("Xong", "olive"),
  SERVED: label("Đã lên", "cocoa"),
  VOID: label("Đã hủy", "brick"),
};

export const KITCHEN_STATION: Record<string, string> = {
  HOT: "Bếp nóng",
  COLD: "Bếp lạnh",
  BAR: "Quầy bar",
  DESSERT: "Tráng miệng",
};

export const RESERVATION_STATUS: Record<string, Label> = {
  PENDING: label("Chờ xác nhận", "amber"),
  CONFIRMED: label("Đã xác nhận", "teal"),
  SEATED: label("Đã nhận bàn", "olive"),
  COMPLETED: label("Hoàn tất", "cocoa"),
  CANCELLED: label("Đã hủy", "brick"),
  NO_SHOW: label("Không đến", "neutral"),
};

export const EMPLOYEE_STATUS: Record<string, Label> = {
  ACTIVE: label("Đang làm", "olive"),
  ON_LEAVE: label("Nghỉ phép", "amber"),
  TERMINATED: label("Đã nghỉ", "neutral"),
};

export const PURCHASE_STATUS: Record<string, Label> = {
  DRAFT: label("Nháp", "neutral"),
  SUBMITTED: label("Đã gửi NCC", "teal"),
  RECEIVED: label("Đã nhận", "olive"),
  CANCELLED: label("Đã hủy", "brick"),
};

export const MEMBERSHIP_TIER: Record<string, Label> = {
  STANDARD: label("Thành viên", "neutral"),
  SILVER: label("Bạc", "teal"),
  GOLD: label("Vàng", "amber"),
  PLATINUM: label("Bạch kim", "cocoa"),
};

export function labelOf(map: Record<string, Label>, key: string): Label {
  return map[key] ?? label(key, "neutral");
}
