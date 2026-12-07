import {
  Body,
  Controller,
  Get,
  Injectable,
  Param,
  Put,
  Query,
} from '@nestjs/common';
import type {
  ApiResponse,
  MenuItemDto,
  PosMenuItemDto,
} from '@restaurant-hub/shared';
import { ok } from '../../common/api-response.js';
import { createCrudController } from '../../common/crud/crud.controller.js';
import {
  containsAny,
  type CrudDelegate,
  CrudService,
} from '../../common/crud/crud.service.js';
import { toNumber } from '../../common/money.js';
import { idParamSchema } from '../../common/pagination.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  effectivePrice,
  MENU_ITEM_SHAPE,
  MODIFIER_GROUP_SHAPE,
  type MenuItemRow,
  toMenuItemDto,
  toModifierGroupDto,
} from './menu-item.mapper.js';
import {
  type BranchMenuItemInput,
  branchMenuItemSchema,
  type ComboItemsInput,
  comboItemsSchema,
  type CreateMenuItemInput,
  createMenuItemSchema,
  type MenuItemListQuery,
  menuItemListQuerySchema,
  type PosMenuQuery,
  posMenuQuerySchema,
  type UpdateMenuItemInput,
  updateMenuItemSchema,
} from './menu.schemas.js';
import { WritePermission } from '../auth/auth.decorators.js';

function groupLinks(groupIds: number[]) {
  return groupIds.map((groupId, sortOrder) => ({ groupId, sortOrder }));
}

export interface BranchMenuSettingDto {
  branchId: number;
  itemId: number;
  priceOverride: number | null;
  isAvailable: boolean;
}

@Injectable()
export class MenuItemsService extends CrudService<
  MenuItemRow,
  MenuItemDto,
  CreateMenuItemInput,
  UpdateMenuItemInput,
  MenuItemListQuery
> {
  protected readonly resourceName = 'Menu item';

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  protected delegate(): CrudDelegate<MenuItemRow> {
    return this.prisma.menuItem as unknown as CrudDelegate<MenuItemRow>;
  }

  protected override shape(): object {
    return MENU_ITEM_SHAPE;
  }

  protected override buildWhere(query: MenuItemListQuery): object {
    return {
      ...containsAny(query.q, ['name', 'sku']),
      ...(query.categoryId && { categoryId: query.categoryId }),
      ...(query.isActive !== undefined && { isActive: query.isActive }),
    };
  }

  protected override orderBy(): object[] {
    return [{ categoryId: 'asc' }, { name: 'asc' }];
  }

  protected override toCreateData({
    modifierGroupIds,
    ...rest
  }: CreateMenuItemInput): object {
    return {
      ...rest,
      modifierGroups: { create: groupLinks(modifierGroupIds) },
    };
  }

  protected override toUpdateData({
    modifierGroupIds,
    ...rest
  }: UpdateMenuItemInput): object {
    if (!modifierGroupIds) return rest;
    return {
      ...rest,
      modifierGroups: { deleteMany: {}, create: groupLinks(modifierGroupIds) },
    };
  }

  protected override toDto(row: MenuItemRow): MenuItemDto {
    return toMenuItemDto(row);
  }

  /** Cấu hình giá / tình trạng bán của món tại một chi nhánh. */
  async setBranchSettings(
    itemId: number,
    branchId: number,
    input: BranchMenuItemInput,
  ): Promise<BranchMenuSettingDto> {
    await this.findOne(itemId);
    const data = {
      priceOverride: input.priceOverride ?? null,
      isAvailable: input.isAvailable,
    };
    const row = await this.prisma.branchMenuItem.upsert({
      where: { branchId_itemId: { branchId, itemId } },
      create: { branchId, itemId, ...data },
      update: data,
    });
    return {
      branchId: row.branchId,
      itemId: row.itemId,
      priceOverride:
        row.priceOverride === null ? null : toNumber(row.priceOverride),
      isAvailable: row.isAvailable,
    };
  }

  /** Thay toàn bộ thành phần của một combo. */
  async setComboItems(
    comboId: number,
    input: ComboItemsInput,
  ): Promise<MenuItemDto> {
    await this.findOne(comboId);
    await this.prisma.$transaction([
      this.prisma.comboItem.deleteMany({ where: { comboId } }),
      this.prisma.comboItem.createMany({
        data: input.items.map((item) => ({ comboId, ...item })),
      }),
      this.prisma.menuItem.update({
        where: { id: comboId },
        data: { isCombo: input.items.length > 0 },
      }),
    ]);
    return this.findOne(comboId);
  }

  /** Menu đang bán tại chi nhánh, kèm giá thực tế và nhóm tùy chọn (cho POS). */
  async posMenu(branchId: number): Promise<PosMenuItemDto[]> {
    const items = await this.prisma.menuItem.findMany({
      where: { isActive: true, category: { isActive: true } },
      orderBy: [{ category: { sortOrder: 'asc' } }, { name: 'asc' }],
      include: {
        category: { select: { name: true } },
        branches: { where: { branchId } },
        modifierGroups: {
          orderBy: { sortOrder: 'asc' },
          select: { groupId: true, group: MODIFIER_GROUP_SHAPE },
        },
      },
    });

    return items.map((item) => {
      const branch = item.branches[0];
      const override = branch?.priceOverride
        ? toNumber(branch.priceOverride)
        : null;
      return {
        ...toMenuItemDto(item),
        price: effectivePrice(toNumber(item.basePrice), override),
        isAvailable: branch?.isAvailable ?? true,
        modifierGroups: item.modifierGroups.map((link) =>
          toModifierGroupDto(link.group),
        ),
      };
    });
  }
}

@WritePermission('menu.manage')
@Controller('menu/items')
export class MenuItemsController extends createCrudController<
  MenuItemDto,
  CreateMenuItemInput,
  UpdateMenuItemInput,
  MenuItemListQuery
>({
  createSchema: createMenuItemSchema,
  updateSchema: updateMenuItemSchema,
  listQuerySchema: menuItemListQuerySchema,
}) {
  constructor(readonly service: MenuItemsService) {
    super();
  }

  @Put(':id/branches/:branchId')
  async setBranchSettings(
    @Param('id', { schema: idParamSchema }) id: number,
    @Param('branchId', { schema: idParamSchema }) branchId: number,
    @Body({ schema: branchMenuItemSchema }) body: BranchMenuItemInput,
  ): Promise<ApiResponse<BranchMenuSettingDto>> {
    return ok(await this.service.setBranchSettings(id, branchId, body));
  }

  @Put(':id/combo-items')
  async setComboItems(
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: comboItemsSchema }) body: ComboItemsInput,
  ): Promise<ApiResponse<MenuItemDto>> {
    return ok(await this.service.setComboItems(id, body));
  }
}

@Controller('menu/pos')
export class PosMenuController {
  constructor(private readonly menuItems: MenuItemsService) {}

  @Get()
  async posMenu(
    @Query({ schema: posMenuQuerySchema }) query: PosMenuQuery,
  ): Promise<ApiResponse<PosMenuItemDto[]>> {
    return ok(await this.menuItems.posMenu(query.branchId));
  }
}
