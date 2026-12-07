import { z } from 'zod';
import { listQuerySchema, optionalIdQuery } from '../../common/pagination.js';

const id = z.number().int().positive();
const phone = z
  .string()
  .trim()
  .regex(/^[0-9+\s-]{8,15}$/, 'Invalid phone number');

export const TABLE_STATUSES = [
  'AVAILABLE',
  'OCCUPIED',
  'RESERVED',
  'CLEANING',
] as const;
export const RESERVATION_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'SEATED',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
] as const;
export type ReservationStatusValue = (typeof RESERVATION_STATUSES)[number];

export const createCustomerSchema = z.object({
  fullName: z.string().trim().min(1).max(120),
  phone,
  email: z.email().nullable().optional(),
  birthday: z.iso.date().nullable().optional(),
  membershipTier: z.string().trim().min(1).max(20).default('STANDARD'),
});
export const updateCustomerSchema = createCustomerSchema.partial();
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;

export const branchScopedQuerySchema = listQuerySchema.extend({
  branchId: optionalIdQuery,
});
export type BranchScopedQuery = z.infer<typeof branchScopedQuerySchema>;

export const createAreaSchema = z.object({
  branchId: id,
  name: z.string().trim().min(1).max(60),
  floor: z.number().int().min(0).max(50).default(1),
  isSmoking: z.boolean().default(false),
});
export const updateAreaSchema = createAreaSchema.partial();
export type CreateAreaInput = z.infer<typeof createAreaSchema>;
export type UpdateAreaInput = z.infer<typeof updateAreaSchema>;

export const tableListQuerySchema = branchScopedQuerySchema.extend({
  areaId: optionalIdQuery,
  status: z.enum(TABLE_STATUSES).optional(),
});
export type TableListQuery = z.infer<typeof tableListQuerySchema>;

export const createTableSchema = z.object({
  areaId: id,
  tableNumber: z.string().trim().min(1).max(10),
  capacity: z.number().int().min(1).max(50),
  qrCode: z.string().trim().min(1).max(120).optional(),
  status: z.enum(TABLE_STATUSES).default('AVAILABLE'),
});
export const updateTableSchema = createTableSchema.partial();
export type CreateTableInput = z.infer<typeof createTableSchema>;
/** Phục vụ/thu ngân chỉ được đổi trạng thái bàn, không sửa cấu hình bàn. */
export const tableStatusSchema = z.object({ status: z.enum(TABLE_STATUSES) });
export type TableStatusInput = z.infer<typeof tableStatusSchema>;
export type UpdateTableInput = z.infer<typeof updateTableSchema>;

export const reservationListQuerySchema = branchScopedQuerySchema.extend({
  date: z.iso.date().optional(),
  status: z.enum(RESERVATION_STATUSES).optional(),
});
export type ReservationListQuery = z.infer<typeof reservationListQuerySchema>;

export const createReservationSchema = z.object({
  branchId: id,
  customerId: id,
  arrivalTime: z.iso.datetime({ offset: true }),
  guestCount: z.number().int().min(1).max(200),
  depositAmount: z.number().min(0).default(0),
  specialRequest: z.string().trim().max(500).nullable().optional(),
  tableIds: z.array(id).default([]),
});
export type CreateReservationInput = z.infer<typeof createReservationSchema>;

export const updateReservationSchema = createReservationSchema
  .omit({ branchId: true, customerId: true })
  .partial();
export type UpdateReservationInput = z.infer<typeof updateReservationSchema>;

export const changeReservationStatusSchema = z.object({
  status: z.enum(RESERVATION_STATUSES),
  employeeId: id.optional(),
});
export type ChangeReservationStatusInput = z.infer<
  typeof changeReservationStatusSchema
>;
