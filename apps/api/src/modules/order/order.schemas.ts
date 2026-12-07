import { z } from 'zod';
import { listQuerySchema, optionalIdQuery } from '../../common/pagination.js';

const id = z.number().int().positive();

export const ORDER_STATUSES = ['OPEN', 'IN_PROGRESS', 'SERVED', 'PAID', 'CANCELLED'] as const;
export const ORDER_TYPES = ['DINE_IN', 'TAKEAWAY', 'DELIVERY'] as const;

export const orderLineSchema = z.object({
  itemId: id,
  quantity: z.number().int().min(1).max(100),
  note: z.string().trim().max(255).optional(),
  optionIds: z.array(id).default([]),
});
export type OrderLineInput = z.infer<typeof orderLineSchema>;

export const createOrderSchema = z
  .object({
    branchId: id,
    tableId: id.nullable().optional(),
    customerId: id.nullable().optional(),
    employeeId: id,
    orderType: z.enum(ORDER_TYPES).default('DINE_IN'),
    guestCount: z.number().int().min(1).max(200).default(1),
    note: z.string().trim().max(500).optional(),
    items: z.array(orderLineSchema).default([]),
  })
  .refine((o) => o.orderType !== 'DINE_IN' || o.tableId, {
    message: 'tableId is required for dine-in orders',
    path: ['tableId'],
  });
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const addItemsSchema = z.object({
  employeeId: id,
  items: z.array(orderLineSchema).min(1),
});
export type AddItemsInput = z.infer<typeof addItemsSchema>;

export const voidItemSchema = z.object({
  employeeId: id,
  reason: z.string().trim().min(1).max(255),
});
export type VoidItemInput = z.infer<typeof voidItemSchema>;

export const employeeActionSchema = z.object({ employeeId: id });
export type EmployeeActionInput = z.infer<typeof employeeActionSchema>;

export const changeOrderStatusSchema = z.object({
  employeeId: id,
  status: z.enum(['SERVED', 'IN_PROGRESS', 'CANCELLED']),
});
export type ChangeOrderStatusInput = z.infer<typeof changeOrderStatusSchema>;

export const updateOrderSchema = z.object({
  customerId: id.nullable().optional(),
  tableId: id.nullable().optional(),
  guestCount: z.number().int().min(1).max(200).optional(),
  note: z.string().trim().max(500).nullable().optional(),
});
export type UpdateOrderInput = z.infer<typeof updateOrderSchema>;

export const orderListQuerySchema = listQuerySchema.extend({
  branchId: optionalIdQuery,
  tableId: optionalIdQuery,
  customerId: optionalIdQuery,
  status: z.enum(ORDER_STATUSES).optional(),
  /** Chỉ order đang phục vụ (OPEN, IN_PROGRESS, SERVED). */
  active: z.stringbool().optional(),
  date: z.iso.date().optional(),
});
export type OrderListQuery = z.infer<typeof orderListQuerySchema>;

export const KITCHEN_ITEM_STATUSES = ['PREPARING', 'READY', 'SERVED'] as const;

export const kitchenQuerySchema = z.object({
  branchId: z.coerce.number().int().positive(),
  station: z.string().trim().min(1).max(40).optional(),
  /** Mặc định chỉ lấy ticket chưa hoàn tất. */
  includeCompleted: z.stringbool().default(false),
});
export type KitchenQuery = z.infer<typeof kitchenQuerySchema>;

export const kitchenItemStatusSchema = z.object({ kitchenStatus: z.enum(KITCHEN_ITEM_STATUSES) });
export type KitchenItemStatusInput = z.infer<typeof kitchenItemStatusSchema>;
