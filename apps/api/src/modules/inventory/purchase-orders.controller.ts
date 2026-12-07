import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import type { ApiResponse, PurchaseOrderDto } from '@restaurant-hub/shared';
import { ok } from '../../common/api-response.js';
import { idParamSchema } from '../../common/pagination.js';
import {
  type CreatePurchaseOrderInput,
  createPurchaseOrderSchema,
  type PurchaseListQuery,
  purchaseListQuerySchema,
  type PurchaseStatusInput,
  purchaseStatusSchema,
  type ReceivePurchaseInput,
  receivePurchaseSchema,
} from './inventory.schemas.js';
import { PurchaseOrdersService } from './purchase-orders.service.js';
import { WritePermission } from '../auth/auth.decorators.js';

@WritePermission('inventory.manage')
@Controller('inventory/purchase-orders')
export class PurchaseOrdersController {
  constructor(private readonly purchaseOrders: PurchaseOrdersService) {}

  @Get()
  async findAll(
    @Query({ schema: purchaseListQuerySchema }) query: PurchaseListQuery,
  ): Promise<ApiResponse<PurchaseOrderDto[]>> {
    const { items, meta } = await this.purchaseOrders.findAll(query);
    return ok(items, meta);
  }

  @Get(':id')
  async findOne(
    @Param('id', { schema: idParamSchema }) id: number,
  ): Promise<ApiResponse<PurchaseOrderDto>> {
    return ok(await this.purchaseOrders.findOne(id));
  }

  @Post()
  async create(
    @Body({ schema: createPurchaseOrderSchema }) body: CreatePurchaseOrderInput,
  ): Promise<ApiResponse<PurchaseOrderDto>> {
    return ok(await this.purchaseOrders.create(body));
  }

  @Patch(':id/status')
  async changeStatus(
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: purchaseStatusSchema }) body: PurchaseStatusInput,
  ): Promise<ApiResponse<PurchaseOrderDto>> {
    return ok(await this.purchaseOrders.changeStatus(id, body));
  }

  @Post(':id/receive')
  @HttpCode(HttpStatus.OK)
  async receive(
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: receivePurchaseSchema }) body: ReceivePurchaseInput,
  ): Promise<ApiResponse<PurchaseOrderDto>> {
    return ok(await this.purchaseOrders.receive(id, body));
  }
}
