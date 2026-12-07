import { Injectable, NotFoundException } from '@nestjs/common';
import type { InventoryDto, RecipeLineDto } from '@restaurant-hub/shared';
import { toNumber } from '../../common/money.js';
import { toSkipTake } from '../../common/pagination.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  INVENTORY_SHAPE,
  MOVEMENT_SHAPE,
  toInventoryDto,
  toMovementDto,
} from './inventory.mapper.js';
import type {
  InventoryQuery,
  InventorySettingsInput,
  MovementListQuery,
  RecipeInput,
  StockAdjustmentInput,
} from './inventory.schemas.js';
import { StockService } from './stock.service.js';

@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stock: StockService,
  ) {}

  /** Tồn kho của chi nhánh; `lowOnly` lọc nguyên liệu dưới mức tối thiểu. */
  async list(query: InventoryQuery): Promise<InventoryDto[]> {
    const rows = await this.prisma.inventory.findMany({
      where: {
        branchId: query.branchId,
        ...(query.q && {
          ingredient: {
            OR: [
              { name: { contains: query.q, mode: 'insensitive' } },
              { code: { contains: query.q, mode: 'insensitive' } },
            ],
          },
        }),
      },
      orderBy: { ingredient: { name: 'asc' } },
      ...INVENTORY_SHAPE,
    });
    const items = rows.map(toInventoryDto);
    return query.lowOnly ? items.filter((item) => item.isLow) : items;
  }

  async updateSettings(
    branchId: number,
    ingredientId: number,
    input: InventorySettingsInput,
  ): Promise<InventoryDto> {
    const row = await this.prisma.inventory.upsert({
      where: { branchId_ingredientId: { branchId, ingredientId } },
      create: { branchId, ingredientId, ...input },
      update: input,
      ...INVENTORY_SHAPE,
    });
    return toInventoryDto(row);
  }

  async adjust(input: StockAdjustmentInput): Promise<InventoryDto> {
    const quantity = input.movementType === 'WASTE' ? -Math.abs(input.quantity) : input.quantity;
    await this.prisma.$transaction((tx) =>
      this.stock.apply(tx, { ...input, quantity, referenceType: 'MANUAL' }),
    );
    const row = await this.prisma.inventory.findUniqueOrThrow({
      where: {
        branchId_ingredientId: { branchId: input.branchId, ingredientId: input.ingredientId },
      },
      ...INVENTORY_SHAPE,
    });
    return toInventoryDto(row);
  }

  async movements(query: MovementListQuery) {
    const where: Prisma.StockMovementWhereInput = {
      ...(query.branchId && { branchId: query.branchId }),
      ...(query.ingredientId && { ingredientId: query.ingredientId }),
      ...(query.movementType && { movementType: query.movementType }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.stockMovement.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        ...MOVEMENT_SHAPE,
        ...toSkipTake(query),
      }),
      this.prisma.stockMovement.count({ where }),
    ]);
    return {
      items: rows.map(toMovementDto),
      meta: { total, page: query.page, limit: query.limit },
    };
  }

  async getRecipe(itemId: number): Promise<RecipeLineDto[]> {
    const rows = await this.prisma.recipe.findMany({
      where: { itemId },
      include: { ingredient: { select: { name: true, unit: true } } },
      orderBy: { ingredient: { name: 'asc' } },
    });
    return rows.map((row) => ({
      ingredientId: row.ingredientId,
      ingredientName: row.ingredient.name,
      unit: row.ingredient.unit,
      quantityRequired: toNumber(row.quantityRequired),
      wasteRate: toNumber(row.wasteRate),
    }));
  }

  /** Thay toàn bộ công thức (định lượng) của một món. */
  async setRecipe(itemId: number, input: RecipeInput): Promise<RecipeLineDto[]> {
    const item = await this.prisma.menuItem.findUnique({ where: { id: itemId } });
    if (!item) throw new NotFoundException(`Menu item ${itemId} not found`);

    await this.prisma.$transaction([
      this.prisma.recipe.deleteMany({ where: { itemId } }),
      this.prisma.recipe.createMany({ data: input.lines.map((line) => ({ itemId, ...line })) }),
    ]);
    return this.getRecipe(itemId);
  }
}
