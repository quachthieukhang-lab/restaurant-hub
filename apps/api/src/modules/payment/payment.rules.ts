import type { DiscountType } from '@restaurant-hub/shared';
import { roundMoney } from '../../common/money.js';

export interface PromotionRule {
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  startAt: Date;
  endAt: Date;
  isActive: boolean;
}

/** Lý do không áp được khuyến mãi, hoặc null nếu hợp lệ. */
export function promotionIneligibility(
  promo: PromotionRule,
  subtotal: number,
  now = new Date(),
): string | null {
  if (!promo.isActive) return 'Promotion is inactive';
  if (now < promo.startAt || now > promo.endAt)
    return 'Promotion is not running at this time';
  if (promo.usageLimit !== null && promo.usedCount >= promo.usageLimit)
    return 'Promotion usage limit reached';
  if (subtotal < promo.minOrderAmount)
    return `Order must be at least ${promo.minOrderAmount}`;
  return null;
}

export function computeDiscount(
  promo: PromotionRule,
  subtotal: number,
): number {
  const raw =
    promo.discountType === 'PERCENT'
      ? (subtotal * promo.discountValue) / 100
      : promo.discountValue;
  const capped =
    promo.maxDiscount !== null ? Math.min(raw, promo.maxDiscount) : raw;
  return roundMoney(Math.min(capped, subtotal));
}

export interface DiscountableLine {
  itemId: number;
  lineTotal: number;
  kitchenStatus: string;
}

/**
 * Số tiền khuyến mãi được tính trên: cả đơn nếu khuyến mãi không giới hạn món,
 * ngược lại chỉ tổng các dòng (chưa huỷ) thuộc món được áp.
 */
export function discountBase(
  subtotal: number,
  lines: DiscountableLine[],
  promoItemIds: number[],
): number {
  if (promoItemIds.length === 0) return subtotal;
  const eligible = new Set(promoItemIds);
  return roundMoney(
    lines
      .filter(
        (line) => line.kitchenStatus !== 'VOID' && eligible.has(line.itemId),
      )
      .reduce((sum, line) => sum + line.lineTotal, 0),
  );
}

/** 1 điểm cho mỗi 10.000đ thanh toán. */
export const VND_PER_LOYALTY_POINT = 10_000;

export function loyaltyPointsFor(amountPaid: number): number {
  return Math.floor(amountPaid / VND_PER_LOYALTY_POINT);
}
