import { computeIngredientUsage, isLowStock } from './stock.rules.js';

describe('computeIngredientUsage', () => {
  const recipes = [
    { itemId: 1, ingredientId: 10, quantityRequired: 0.2, wasteRate: 0.1 },
    { itemId: 1, ingredientId: 11, quantityRequired: 1, wasteRate: 0 },
    { itemId: 2, ingredientId: 10, quantityRequired: 0.15, wasteRate: 0 },
  ];

  it('multiplies by quantity and waste, and sums shared ingredients', () => {
    const usage = computeIngredientUsage(recipes, [
      { itemId: 1, quantity: 2 },
      { itemId: 2, quantity: 1 },
    ]);

    expect(usage.get(10)).toBe(0.59);
    expect(usage.get(11)).toBe(2);
  });

  it('ignores items without a recipe', () => {
    expect(computeIngredientUsage(recipes, [{ itemId: 99, quantity: 3 }]).size).toBe(0);
  });
});

describe('isLowStock', () => {
  it('flags stock at or under the minimum', () => {
    expect(isLowStock(5, 5)).toBe(true);
    expect(isLowStock(6, 5)).toBe(false);
  });

  it('never flags when no minimum is configured', () => {
    expect(isLowStock(0, 0)).toBe(false);
  });
});
