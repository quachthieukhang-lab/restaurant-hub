import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import type {
  ApiResponse,
  InventoryDto,
  RecipeLineDto,
  StockMovementDto,
} from '@restaurant-hub/shared';
import { ok } from '../../common/api-response.js';
import { idParamSchema } from '../../common/pagination.js';
import {
  type InventoryQuery,
  inventoryQuerySchema,
  type InventorySettingsInput,
  inventorySettingsSchema,
  type MovementListQuery,
  movementListQuerySchema,
  type RecipeInput,
  recipeSchema,
  type StockAdjustmentInput,
  stockAdjustmentSchema,
} from './inventory.schemas.js';
import { InventoryService } from './inventory.service.js';
import { WritePermission } from '../auth/auth.decorators.js';

@WritePermission('inventory.manage')
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Get('stock')
  async list(
    @Query({ schema: inventoryQuerySchema }) query: InventoryQuery,
  ): Promise<ApiResponse<InventoryDto[]>> {
    return ok(await this.inventory.list(query));
  }

  @Put('stock/:branchId/:ingredientId')
  async updateSettings(
    @Param('branchId', { schema: idParamSchema }) branchId: number,
    @Param('ingredientId', { schema: idParamSchema }) ingredientId: number,
    @Body({ schema: inventorySettingsSchema }) body: InventorySettingsInput,
  ): Promise<ApiResponse<InventoryDto>> {
    return ok(await this.inventory.updateSettings(branchId, ingredientId, body));
  }

  @Post('adjustments')
  async adjust(
    @Body({ schema: stockAdjustmentSchema }) body: StockAdjustmentInput,
  ): Promise<ApiResponse<InventoryDto>> {
    return ok(await this.inventory.adjust(body));
  }

  @Get('movements')
  async movements(
    @Query({ schema: movementListQuerySchema }) query: MovementListQuery,
  ): Promise<ApiResponse<StockMovementDto[]>> {
    const { items, meta } = await this.inventory.movements(query);
    return ok(items, meta);
  }

  @Get('recipes/:itemId')
  async getRecipe(
    @Param('itemId', { schema: idParamSchema }) itemId: number,
  ): Promise<ApiResponse<RecipeLineDto[]>> {
    return ok(await this.inventory.getRecipe(itemId));
  }

  @Put('recipes/:itemId')
  async setRecipe(
    @Param('itemId', { schema: idParamSchema }) itemId: number,
    @Body({ schema: recipeSchema }) body: RecipeInput,
  ): Promise<ApiResponse<RecipeLineDto[]>> {
    return ok(await this.inventory.setRecipe(itemId, body));
  }
}
