export interface RecipeLine {
  itemId: number;
  ingredientId: number;
  quantityRequired: number;
  wasteRate: number;
}

export interface SoldLine {
  itemId: number;
  quantity: number;
}

/** Lượng nguyên liệu cần cho các món đã bán: định lượng × (1 + hao hụt) × số lượng. */
export function computeIngredientUsage(recipes: RecipeLine[], sold: SoldLine[]): Map<number, number> {
  const usage = new Map<number, number>();
  for (const line of sold) {
    for (const recipe of recipes) {
      if (recipe.itemId !== line.itemId) continue;
      const needed = recipe.quantityRequired * (1 + recipe.wasteRate) * line.quantity;
      usage.set(recipe.ingredientId, roundQuantity((usage.get(recipe.ingredientId) ?? 0) + needed));
    }
  }
  return usage;
}

/** Số lượng kho lưu 3 chữ số thập phân. */
export function roundQuantity(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function isLowStock(onHand: number, minStock: number): boolean {
  return minStock > 0 && onHand <= minStock;
}
