import {
  calculateTotals,
  canAdvanceKitchenStatus,
  canChangeOrderStatus,
  validateModifierSelection,
} from './order.rules.js';

describe('calculateTotals', () => {
  const rates = { serviceChargeRate: 0.05, vatRate: 0.08 };

  it('adds service charge and VAT for dine-in', () => {
    expect(calculateTotals([100_000, 50_000], 0, 'DINE_IN', rates)).toEqual({
      subtotal: 150_000,
      discountAmount: 0,
      serviceCharge: 7_500,
      taxAmount: 12_600,
      totalAmount: 170_100,
    });
  });

  it('skips service charge for takeaway and applies discount before tax', () => {
    expect(calculateTotals([200_000], 20_000, 'TAKEAWAY', rates)).toEqual({
      subtotal: 200_000,
      discountAmount: 20_000,
      serviceCharge: 0,
      taxAmount: 14_400,
      totalAmount: 194_400,
    });
  });

  it('never discounts more than the subtotal', () => {
    expect(calculateTotals([50_000], 80_000, 'TAKEAWAY', rates).totalAmount).toBe(0);
  });
});

describe('validateModifierSelection', () => {
  const groups = [
    { id: 1, name: 'Size', minSelect: 1, maxSelect: 1, optionIds: [10, 11] },
    { id: 2, name: 'Topping', minSelect: 0, maxSelect: 2, optionIds: [20, 21, 22] },
  ];

  it('accepts a valid selection', () => {
    expect(validateModifierSelection(groups, [10, 20, 21])).toBeNull();
  });

  it('requires the minimum of a required group', () => {
    expect(validateModifierSelection(groups, [20])).toContain('at least 1');
  });

  it('rejects more than the maximum', () => {
    expect(validateModifierSelection(groups, [10, 20, 21, 22])).toContain('at most 2');
  });

  it('rejects options from other items', () => {
    expect(validateModifierSelection(groups, [10, 99])).toContain('Option 99');
  });
});

describe('status transitions', () => {
  it('allows cancelling an open order but not a paid one', () => {
    expect(canChangeOrderStatus('OPEN', 'CANCELLED')).toBe(true);
    expect(canChangeOrderStatus('PAID', 'CANCELLED')).toBe(false);
  });

  it('only moves kitchen items forward', () => {
    expect(canAdvanceKitchenStatus('SENT', 'READY')).toBe(true);
    expect(canAdvanceKitchenStatus('READY', 'PREPARING')).toBe(false);
    expect(canAdvanceKitchenStatus('PENDING', 'READY')).toBe(false);
  });
});
