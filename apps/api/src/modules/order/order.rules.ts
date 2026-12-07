import type { KitchenStatus, OrderStatus, OrderType } from '@restaurant-hub/shared';
import { roundMoney } from '../../common/money.js';

export interface PricingRates {
  /** Phí phục vụ, chỉ áp dụng cho DINE_IN. */
  serviceChargeRate: number;
  vatRate: number;
}

export const DEFAULT_PRICING_RATES: PricingRates = { serviceChargeRate: 0.05, vatRate: 0.08 };

export interface OrderTotals {
  subtotal: number;
  discountAmount: number;
  serviceCharge: number;
  taxAmount: number;
  totalAmount: number;
}

/**
 * Tổng tiền: (subtotal - giảm giá) + phí phục vụ, rồi VAT tính trên cả hai.
 * Giảm giá không vượt quá subtotal.
 */
export function calculateTotals(
  lineTotals: number[],
  discount: number,
  orderType: OrderType,
  rates: PricingRates = DEFAULT_PRICING_RATES,
): OrderTotals {
  const subtotal = roundMoney(lineTotals.reduce((sum, value) => sum + value, 0));
  const discountAmount = roundMoney(Math.min(Math.max(discount, 0), subtotal));
  const taxable = subtotal - discountAmount;
  const serviceCharge = orderType === 'DINE_IN' ? roundMoney(taxable * rates.serviceChargeRate) : 0;
  const taxAmount = roundMoney((taxable + serviceCharge) * rates.vatRate);
  return {
    subtotal,
    discountAmount,
    serviceCharge,
    taxAmount,
    totalAmount: taxable + serviceCharge + taxAmount,
  };
}

export function lineTotal(unitPrice: number, quantity: number): number {
  return roundMoney(unitPrice * quantity);
}

export interface ModifierGroupRule {
  id: number;
  name: string;
  minSelect: number;
  maxSelect: number;
  optionIds: number[];
}

/** Trả về thông báo lỗi nếu lựa chọn tùy chọn không hợp lệ với các nhóm của món, ngược lại null. */
export function validateModifierSelection(groups: ModifierGroupRule[], optionIds: number[]): string | null {
  const allowed = new Set(groups.flatMap((g) => g.optionIds));
  const invalid = optionIds.find((id) => !allowed.has(id));
  if (invalid !== undefined) return `Option ${invalid} is not available for this item`;
  if (new Set(optionIds).size !== optionIds.length) return 'Duplicate options';

  for (const group of groups) {
    const count = optionIds.filter((id) => group.optionIds.includes(id)).length;
    if (count < group.minSelect) return `Choose at least ${group.minSelect} option(s) for "${group.name}"`;
    if (count > group.maxSelect) return `Choose at most ${group.maxSelect} option(s) for "${group.name}"`;
  }
  return null;
}

/** Chuyển trạng thái order bằng tay (gửi bếp và thanh toán có luồng riêng). */
const MANUAL_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  OPEN: ['CANCELLED'],
  IN_PROGRESS: ['SERVED', 'CANCELLED'],
  SERVED: ['IN_PROGRESS'],
  PAID: [],
  CANCELLED: [],
};

export function canChangeOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return MANUAL_ORDER_TRANSITIONS[from].includes(to);
}

/** Order còn cho phép thêm món. */
export const EDITABLE_ORDER_STATUSES: readonly OrderStatus[] = ['OPEN', 'IN_PROGRESS', 'SERVED'];

const KITCHEN_FLOW: readonly KitchenStatus[] = ['SENT', 'PREPARING', 'READY', 'SERVED'];

/** Bếp chỉ đi tiến theo SENT → PREPARING → READY → SERVED. */
export function canAdvanceKitchenStatus(from: KitchenStatus, to: KitchenStatus): boolean {
  const fromIndex = KITCHEN_FLOW.indexOf(from);
  const toIndex = KITCHEN_FLOW.indexOf(to);
  return fromIndex !== -1 && toIndex > fromIndex;
}
