import { z } from 'zod';
import { listQuerySchema, optionalIdQuery } from '../../common/pagination.js';

const id = z.number().int().positive();
const quantity = z.number().positive().max(1_000_000);
const money = z.number().min(0).max(1_000_000_000);

export const PURCHASE_STATUSES = ['DRAFT', 'SUBMITTED', 'RECEIVED', 'CANCELLED'] as const;
export const MOVEMENT_TYPES = ['PURCHASE_IN', 'SALE_OUT', 'ADJUSTMENT', 'WASTE'] as const;
export type MovementTypeValue = (typeof MOVEMENT_TYPES)[number];

export const createIngredientSchema = z.object({
  code: z.string().trim().min(1).max(30),
  name: z.string().trim().min(1).max(120),
  unit: z.string().trim().min(1).max(20),
  costPerUnit: money,
  shelfLifeDays: z.number().int().min(0).max(3650).nullable().optional(),
  isActive: z.boolean().default(true),
});
export const updateIngredientSchema = createIngredientSchema.partial();
export type CreateIngredientInput = z.infer<typeof createIngredientSchema>;
export type UpdateIngredientInput = z.infer<typeof updateIngredientSchema>;

export const createSupplierSchema = z.object({
  name: z.string().trim().min(1).max(120),
  taxCode: z.string().trim().max(20).nullable().optional(),
  contactName: z.string().trim().max(120).nullable().optional(),
  phone: z.string().trim().max(20).nullable().optional(),
  email: z.email().nullable().optional(),
  address: z.string().trim().max(255).nullable().optional(),
  isActive: z.boolean().default(true),
});
export const updateSupplierSchema = createSupplierSchema.partial();
export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>;

export const inventoryQuerySchema = z.object({
  branchId: z.coerce.number().int().positive(),
  lowOnly: z.stringbool().optional(),
  q: z.string().trim().min(1).max(100).optional(),
});
export type InventoryQuery = z.infer<typeof inventoryQuerySchema>;

export const inventorySettingsSchema = z.object({
  minStock: z.number().min(0),
  reorderQuantity: z.number().min(0),
});
export type InventorySettingsInput = z.infer<typeof inventorySettingsSchema>;

export const stockAdjustmentSchema = z.object({
  branchId: id,
  ingredientId: id,
  employeeId: id,
  movementType: z.enum(['ADJUSTMENT', 'WASTE']),
  /** Dương = nhập thêm, âm = xuất. WASTE luôn được tính là xuất. */
  quantity: z.number().refine((v) => v !== 0, 'quantity must not be 0'),
  note: z.string().trim().max(255).optional(),
});
export type StockAdjustmentInput = z.infer<typeof stockAdjustmentSchema>;

export const movementListQuerySchema = listQuerySchema.extend({
  branchId: optionalIdQuery,
  ingredientId: optionalIdQuery,
  movementType: z.enum(MOVEMENT_TYPES).optional(),
});
export type MovementListQuery = z.infer<typeof movementListQuerySchema>;

export const recipeSchema = z.object({
  lines: z.array(
    z.object({
      ingredientId: id,
      quantityRequired: quantity,
      wasteRate: z.number().min(0).max(1).default(0),
    }),
  ),
});
export type RecipeInput = z.infer<typeof recipeSchema>;

export const purchaseListQuerySchema = listQuerySchema.extend({
  branchId: optionalIdQuery,
  supplierId: optionalIdQuery,
  status: z.enum(PURCHASE_STATUSES).optional(),
});
export type PurchaseListQuery = z.infer<typeof purchaseListQuerySchema>;

export const createPurchaseOrderSchema = z.object({
  supplierId: id,
  branchId: id,
  employeeId: id,
  expectedDate: z.iso.date().nullable().optional(),
  items: z
    .array(z.object({ ingredientId: id, quantityOrdered: quantity, unitPrice: money }))
    .min(1),
});
export type CreatePurchaseOrderInput = z.infer<typeof createPurchaseOrderSchema>;

export const purchaseStatusSchema = z.object({ status: z.enum(['SUBMITTED', 'CANCELLED']) });
export type PurchaseStatusInput = z.infer<typeof purchaseStatusSchema>;

export const receivePurchaseSchema = z.object({
  employeeId: id,
  items: z
    .array(
      z.object({
        ingredientId: id,
        quantityReceived: z.number().min(0),
        expiryDate: z.iso.date().nullable().optional(),
      }),
    )
    .min(1),
});
export type ReceivePurchaseInput = z.infer<typeof receivePurchaseSchema>;
