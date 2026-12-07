import type {
  KitchenStatus,
  OrderDetailDto,
  OrderItemDto,
  OrderStatus,
  OrderSummaryDto,
  OrderType,
  PaymentStatus,
} from '@restaurant-hub/shared';
import { toNumber } from '../../common/money.js';
import type { Prisma } from '../../generated/prisma/client.js';

export const ORDER_ITEM_SHAPE = {
  include: {
    item: { select: { name: true, kitchenStation: true } },
    modifiers: { include: { option: { select: { name: true } } } },
  },
} as const;
export type OrderItemRow = Prisma.OrderItemGetPayload<typeof ORDER_ITEM_SHAPE>;

export const ORDER_SUMMARY_SHAPE = {
  include: {
    table: { select: { tableNumber: true } },
    customer: { select: { fullName: true } },
    employee: { select: { fullName: true } },
  },
} as const;
export type OrderSummaryRow = Prisma.OrderGetPayload<typeof ORDER_SUMMARY_SHAPE>;

export const ORDER_DETAIL_SHAPE = {
  include: {
    ...ORDER_SUMMARY_SHAPE.include,
    items: { ...ORDER_ITEM_SHAPE, orderBy: { id: 'asc' } },
    payments: {
      include: {
        method: { select: { name: true } },
        employee: { select: { fullName: true } },
        refunds: { select: { amount: true } },
      },
      orderBy: { id: 'asc' },
    },
    promotions: { include: { promotion: { select: { code: true } } } },
    invoice: { select: { id: true } },
  },
} as const;
export type OrderDetailRow = Prisma.OrderGetPayload<typeof ORDER_DETAIL_SHAPE>;

export function toOrderItemDto(row: OrderItemRow): OrderItemDto {
  return {
    id: row.id,
    itemId: row.itemId,
    itemName: row.item.name,
    kitchenStation: row.item.kitchenStation,
    ticketId: row.ticketId,
    quantity: row.quantity,
    unitPrice: toNumber(row.unitPrice),
    lineTotal: toNumber(row.lineTotal),
    note: row.note,
    kitchenStatus: row.kitchenStatus as KitchenStatus,
    voidReason: row.voidReason,
    modifiers: row.modifiers.map((m) => ({
      optionId: m.optionId,
      name: m.option.name,
      extraPrice: toNumber(m.extraPrice),
    })),
  };
}

export function toOrderSummaryDto(row: OrderSummaryRow): OrderSummaryDto {
  return {
    id: row.id,
    code: row.code,
    branchId: row.branchId,
    tableId: row.tableId,
    tableNumber: row.table?.tableNumber ?? null,
    customerId: row.customerId,
    customerName: row.customer?.fullName ?? null,
    employeeId: row.employeeId,
    employeeName: row.employee.fullName,
    orderType: row.orderType as OrderType,
    guestCount: row.guestCount,
    subtotal: toNumber(row.subtotal),
    discountAmount: toNumber(row.discountAmount),
    serviceCharge: toNumber(row.serviceCharge),
    taxAmount: toNumber(row.taxAmount),
    totalAmount: toNumber(row.totalAmount),
    status: row.status as OrderStatus,
    note: row.note,
    createdAt: row.createdAt.toISOString(),
    closedAt: row.closedAt?.toISOString() ?? null,
  };
}

export function toOrderDetailDto(row: OrderDetailRow): OrderDetailDto {
  const payments = row.payments.map((p) => ({
    id: p.id,
    orderId: p.orderId,
    methodId: p.methodId,
    methodName: p.method.name,
    employeeId: p.employeeId,
    employeeName: p.employee.fullName,
    amount: toNumber(p.amount),
    tipAmount: toNumber(p.tipAmount),
    refundedAmount: p.refunds.reduce((sum, r) => sum + toNumber(r.amount), 0),
    transactionRef: p.transactionRef,
    status: p.status as PaymentStatus,
    paidAt: p.paidAt?.toISOString() ?? null,
  }));
  const summary = toOrderSummaryDto(row);
  const paidAmount = payments
    .filter((p) => p.status === 'COMPLETED')
    .reduce((sum, p) => sum + p.amount - p.refundedAmount, 0);

  return {
    ...summary,
    items: row.items.map(toOrderItemDto),
    payments,
    promotions: row.promotions.map((p) => ({
      promotionId: p.promotionId,
      code: p.promotion.code,
      discountApplied: toNumber(p.discountApplied),
    })),
    paidAmount,
    balanceDue: Math.max(summary.totalAmount - paidAmount, 0),
    invoiceId: row.invoice?.id ?? null,
  };
}
