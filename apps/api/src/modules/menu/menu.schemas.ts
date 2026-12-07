import { z } from 'zod';
import { listQuerySchema, optionalIdQuery } from '../../common/pagination.js';

const id = z.number().int().positive();
const money = z.number().min(0).max(1_000_000_000);

/** Ảnh món: URL http(s) hoặc đường dẫn tĩnh của web app (`/images/...`); không nhận `javascript:`, `data:`, `//host`. */
export const imageUrlSchema = z.union([
  z.url({ protocol: /^https?$/ }).max(2000),
  z
    .string()
    .max(300)
    .regex(/^\/(?!\/)[\w\-./]+$/, 'Đường dẫn ảnh không hợp lệ'),
]);

export const menuItemListQuerySchema = listQuerySchema.extend({
  categoryId: optionalIdQuery,
  isActive: z.stringbool().optional(),
});
export type MenuItemListQuery = z.infer<typeof menuItemListQuerySchema>;

export const createMenuItemSchema = z.object({
  categoryId: id,
  sku: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).nullable().optional(),
  basePrice: money,
  imageUrl: imageUrlSchema.nullable().optional(),
  prepTimeMin: z.number().int().min(0).max(600).default(0),
  kitchenStation: z.string().trim().min(1).max(40),
  isCombo: z.boolean().default(false),
  isActive: z.boolean().default(true),
  modifierGroupIds: z.array(id).default([]),
});
export const updateMenuItemSchema = createMenuItemSchema.partial();
export type CreateMenuItemInput = z.infer<typeof createMenuItemSchema>;
export type UpdateMenuItemInput = z.infer<typeof updateMenuItemSchema>;

export const branchMenuItemSchema = z.object({
  priceOverride: money.nullable().optional(),
  isAvailable: z.boolean(),
});
export type BranchMenuItemInput = z.infer<typeof branchMenuItemSchema>;

export const comboItemsSchema = z.object({
  items: z.array(
    z.object({ itemId: id, quantity: z.number().int().min(1).max(50) }),
  ),
});
export type ComboItemsInput = z.infer<typeof comboItemsSchema>;

const modifierOptionSchema = z.object({
  id: id.optional(),
  name: z.string().trim().min(1).max(80),
  extraPrice: money.default(0),
  isDefault: z.boolean().default(false),
});

export const createModifierGroupSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    minSelect: z.number().int().min(0).max(20).default(0),
    maxSelect: z.number().int().min(1).max(20).default(1),
    options: z.array(modifierOptionSchema).min(1),
  })
  .refine((g) => g.minSelect <= g.maxSelect, {
    message: 'minSelect must be <= maxSelect',
  });
export const updateModifierGroupSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  minSelect: z.number().int().min(0).max(20).optional(),
  maxSelect: z.number().int().min(1).max(20).optional(),
  /** Danh sách đầy đủ: option có id được cập nhật, không id được tạo mới, thiếu thì bị xóa. */
  options: z.array(modifierOptionSchema).min(1).optional(),
});
export type CreateModifierGroupInput = z.infer<
  typeof createModifierGroupSchema
>;
export type UpdateModifierGroupInput = z.infer<
  typeof updateModifierGroupSchema
>;

export const posMenuQuerySchema = z.object({
  branchId: z.coerce.number().int().positive(),
});
export type PosMenuQuery = z.infer<typeof posMenuQuerySchema>;
