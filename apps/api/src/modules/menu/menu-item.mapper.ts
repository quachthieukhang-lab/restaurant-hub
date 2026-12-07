import type { MenuItemDto, ModifierGroupDto } from '@restaurant-hub/shared';
import { toNumber } from '../../common/money.js';
import type { Prisma } from '../../generated/prisma/client.js';

export const MODIFIER_GROUP_SHAPE = {
  include: { options: { orderBy: { id: 'asc' } } },
} as const;
export type ModifierGroupRow = Prisma.ModifierGroupGetPayload<typeof MODIFIER_GROUP_SHAPE>;

export const MENU_ITEM_SHAPE = {
  include: {
    category: { select: { name: true } },
    modifierGroups: { select: { groupId: true }, orderBy: { sortOrder: 'asc' } },
  },
} as const;
export type MenuItemRow = Prisma.MenuItemGetPayload<typeof MENU_ITEM_SHAPE>;

export function toModifierGroupDto(row: ModifierGroupRow): ModifierGroupDto {
  return {
    id: row.id,
    name: row.name,
    minSelect: row.minSelect,
    maxSelect: row.maxSelect,
    options: row.options.map((o) => ({
      id: o.id,
      groupId: o.groupId,
      name: o.name,
      extraPrice: toNumber(o.extraPrice),
      isDefault: o.isDefault,
    })),
  };
}

export function toMenuItemDto(row: MenuItemRow): MenuItemDto {
  return {
    id: row.id,
    categoryId: row.categoryId,
    categoryName: row.category.name,
    sku: row.sku,
    name: row.name,
    description: row.description,
    basePrice: toNumber(row.basePrice),
    imageUrl: row.imageUrl,
    prepTimeMin: row.prepTimeMin,
    kitchenStation: row.kitchenStation,
    isCombo: row.isCombo,
    isActive: row.isActive,
    modifierGroupIds: row.modifierGroups.map((g) => g.groupId),
  };
}

/** Giá bán tại chi nhánh: giá override nếu có, ngược lại giá gốc. */
export function effectivePrice(basePrice: number, priceOverride: number | null | undefined): number {
  return priceOverride ?? basePrice;
}
