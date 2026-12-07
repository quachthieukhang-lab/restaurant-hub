import {
  computeDiscount,
  discountBase,
  loyaltyPointsFor,
  type PromotionRule,
  promotionIneligibility,
} from './payment.rules.js';

const now = new Date('2026-12-01T12:00:00Z');
const base: PromotionRule = {
  discountType: 'PERCENT',
  discountValue: 10,
  minOrderAmount: 100_000,
  maxDiscount: 50_000,
  usageLimit: 100,
  usedCount: 0,
  startAt: new Date('2026-11-01T00:00:00Z'),
  endAt: new Date('2026-12-31T23:59:59Z'),
  isActive: true,
};

describe('promotionIneligibility', () => {
  it('accepts a running promotion above the minimum', () => {
    expect(promotionIneligibility(base, 200_000, now)).toBeNull();
  });

  it.each([
    [{ isActive: false }, 'inactive'],
    [{ endAt: new Date('2026-11-30T00:00:00Z') }, 'not running'],
    [{ usedCount: 100 }, 'limit'],
  ])('rejects %o', (override, reason) => {
    expect(promotionIneligibility({ ...base, ...override }, 200_000, now)).toContain(reason);
  });

  it('rejects orders under the minimum amount', () => {
    expect(promotionIneligibility(base, 50_000, now)).toContain('at least');
  });
});

describe('computeDiscount', () => {
  it('applies percent with a cap', () => {
    expect(computeDiscount(base, 200_000)).toBe(20_000);
    expect(computeDiscount(base, 1_000_000)).toBe(50_000);
  });

  it('applies fixed amounts without exceeding the subtotal', () => {
    const fixed = { ...base, discountType: 'FIXED' as const, discountValue: 30_000, maxDiscount: null };
    expect(computeDiscount(fixed, 200_000)).toBe(30_000);
    expect(computeDiscount(fixed, 20_000)).toBe(20_000);
  });
});

describe('loyaltyPointsFor', () => {
  it('gives one point per 10,000 VND', () => {
    expect(loyaltyPointsFor(259_000)).toBe(25);
  });
});

describe('discountBase', () => {
  const lines = [
    { itemId: 1, lineTotal: 85_000, kitchenStatus: 'SERVED' },
    { itemId: 2, lineTotal: 39_000, kitchenStatus: 'PENDING' },
    { itemId: 1, lineTotal: 85_000, kitchenStatus: 'VOID' },
  ];

  it('uses the whole subtotal when the promotion is not limited to items', () => {
    expect(discountBase(124_000, lines, [])).toBe(124_000);
  });

  it('only counts non-voided lines of the promoted items', () => {
    expect(discountBase(124_000, lines, [1])).toBe(85_000);
  });

  it('is zero when the order has none of the promoted items', () => {
    expect(discountBase(124_000, lines, [99])).toBe(0);
  });
});
