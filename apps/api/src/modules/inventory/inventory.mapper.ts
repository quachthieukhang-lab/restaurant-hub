import type { InventoryDto, MovementType, StockMovementDto } from '@restaurant-hub/shared';
import { toNumber } from '../../common/money.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { isLowStock } from './stock.rules.js';

export const INVENTORY_SHAPE = {
  include: { ingredient: { select: { code: true, name: true, unit: true } } },
} as const;
export type InventoryRow = Prisma.InventoryGetPayload<typeof INVENTORY_SHAPE>;

export const MOVEMENT_SHAPE = {
  include: {
    ingredient: { select: { name: true, unit: true } },
    employee: { select: { fullName: true } },
  },
} as const;
export type MovementRow = Prisma.StockMovementGetPayload<typeof MOVEMENT_SHAPE>;

export function toInventoryDto(row: InventoryRow): InventoryDto {
  const quantityOnHand = toNumber(row.quantityOnHand);
  const minStock = toNumber(row.minStock);
  return {
    branchId: row.branchId,
    ingredientId: row.ingredientId,
    ingredientCode: row.ingredient.code,
    ingredientName: row.ingredient.name,
    unit: row.ingredient.unit,
    quantityOnHand,
    minStock,
    reorderQuantity: toNumber(row.reorderQuantity),
    isLow: isLowStock(quantityOnHand, minStock),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toMovementDto(row: MovementRow): StockMovementDto {
  return {
    id: row.id,
    branchId: row.branchId,
    ingredientId: row.ingredientId,
    ingredientName: row.ingredient.name,
    unit: row.ingredient.unit,
    employeeId: row.employeeId,
    employeeName: row.employee.fullName,
    movementType: row.movementType as MovementType,
    quantity: toNumber(row.quantity),
    referenceType: row.referenceType,
    referenceId: row.referenceId,
    note: row.note,
    createdAt: row.createdAt.toISOString(),
  };
}
