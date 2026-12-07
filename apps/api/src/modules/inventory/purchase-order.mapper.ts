import type { PurchaseOrderDto, PurchaseStatus } from '@restaurant-hub/shared';
import { toNumber } from '../../common/money.js';
import { toDateOnly } from '../../common/serialize.js';
import type { Prisma } from '../../generated/prisma/client.js';

export const PO_SHAPE = {
  include: {
    supplier: { select: { name: true } },
    employee: { select: { fullName: true } },
    items: { include: { ingredient: { select: { name: true, unit: true } } } },
  },
} as const;
export type PurchaseRow = Prisma.PurchaseOrderGetPayload<typeof PO_SHAPE>;

export function toPurchaseDto(row: PurchaseRow): PurchaseOrderDto {
  return {
    id: row.id,
    poNumber: row.poNumber,
    supplierId: row.supplierId,
    supplierName: row.supplier.name,
    branchId: row.branchId,
    employeeId: row.employeeId,
    employeeName: row.employee.fullName,
    expectedDate: toDateOnly(row.expectedDate),
    totalAmount: toNumber(row.totalAmount),
    status: row.status as PurchaseStatus,
    createdAt: row.createdAt.toISOString(),
    receivedAt: row.receivedAt?.toISOString() ?? null,
    items: row.items.map((item) => ({
      ingredientId: item.ingredientId,
      ingredientName: item.ingredient.name,
      unit: item.ingredient.unit,
      quantityOrdered: toNumber(item.quantityOrdered),
      quantityReceived: toNumber(item.quantityReceived),
      unitPrice: toNumber(item.unitPrice),
      expiryDate: toDateOnly(item.expiryDate),
    })),
  };
}
