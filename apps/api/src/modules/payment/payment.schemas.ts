import { z } from 'zod';
import { listQuerySchema, optionalIdQuery } from '../../common/pagination.js';

const id = z.number().int().positive();
const money = z.number().min(0).max(1_000_000_000);

export const DISCOUNT_TYPES = ['PERCENT', 'FIXED'] as const;

export const createPaymentMethodSchema = z.object({
  code: z.string().trim().min(1).max(30),
  name: z.string().trim().min(1).max(80),
  isActive: z.boolean().default(true),
});
export const updatePaymentMethodSchema = createPaymentMethodSchema.partial();
export type CreatePaymentMethodInput = z.infer<typeof createPaymentMethodSchema>;
export type UpdatePaymentMethodInput = z.infer<typeof updatePaymentMethodSchema>;

const promotionBase = z.object({
  code: z.string().trim().toUpperCase().min(3).max(30),
  name: z.string().trim().min(1).max(120),
  discountType: z.enum(DISCOUNT_TYPES),
  discountValue: z.number().positive(),
  minOrderAmount: money.default(0),
  maxDiscount: money.nullable().optional(),
  usageLimit: z.number().int().min(1).nullable().optional(),
  startAt: z.iso.datetime({ offset: true }),
  endAt: z.iso.datetime({ offset: true }),
  isActive: z.boolean().default(true),
  /** Món được áp; rỗng = áp cho cả đơn. */
  itemIds: z.array(id).max(200).default([]),
});
export const createPromotionSchema = promotionBase
  .refine((p) => p.discountType !== 'PERCENT' || p.discountValue <= 100, {
    message: 'Percent discount must be <= 100',
    path: ['discountValue'],
  })
  .refine((p) => new Date(p.startAt) < new Date(p.endAt), {
    message: 'startAt must be before endAt',
    path: ['endAt'],
  });
export const updatePromotionSchema = promotionBase.partial().extend({ itemIds: z.array(id).max(200).optional() });
export type CreatePromotionInput = z.infer<typeof createPromotionSchema>;
export type UpdatePromotionInput = z.infer<typeof updatePromotionSchema>;

export const applyPromotionSchema = z.object({
  code: z.string().trim().toUpperCase().min(1).max(30),
  employeeId: id,
});
export type ApplyPromotionInput = z.infer<typeof applyPromotionSchema>;

export const createPaymentSchema = z.object({
  methodId: id,
  employeeId: id,
  amount: z.number().positive().max(1_000_000_000),
  tipAmount: money.default(0),
  transactionRef: z.string().trim().max(80).optional(),
});
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;

export const createRefundSchema = z.object({
  approvedById: id,
  amount: z.number().positive(),
  reason: z.string().trim().min(1).max(255),
});
export type CreateRefundInput = z.infer<typeof createRefundSchema>;

export const createInvoiceSchema = z.object({
  taxCode: z.string().trim().max(20).nullable().optional(),
  companyName: z.string().trim().max(200).nullable().optional(),
});
export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;

export const paymentListQuerySchema = listQuerySchema.extend({
  orderId: optionalIdQuery,
  branchId: optionalIdQuery,
  date: z.iso.date().optional(),
});
export type PaymentListQuery = z.infer<typeof paymentListQuerySchema>;

export const dashboardQuerySchema = z.object({
  branchId: z.coerce.number().int().positive(),
  date: z.iso.date().optional(),
});
export type DashboardQuery = z.infer<typeof dashboardQuerySchema>;
