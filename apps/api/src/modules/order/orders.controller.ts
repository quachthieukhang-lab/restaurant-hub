import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import type {
  ApiResponse,
  AuthUserDto,
  KitchenTicketDto,
  OrderDetailDto,
  OrderSummaryDto,
} from '@restaurant-hub/shared';
import { ok } from '../../common/api-response.js';
import { idParamSchema } from '../../common/pagination.js';
import { KitchenService } from './kitchen.service.js';
import {
  type AddItemsInput,
  addItemsSchema,
  type ChangeOrderStatusInput,
  changeOrderStatusSchema,
  type CreateOrderInput,
  createOrderSchema,
  type EmployeeActionInput,
  employeeActionSchema,
  type KitchenItemStatusInput,
  kitchenItemStatusSchema,
  type KitchenQuery,
  kitchenQuerySchema,
  type OrderListQuery,
  orderListQuerySchema,
  type UpdateOrderInput,
  updateOrderSchema,
  type VoidItemInput,
  voidItemSchema,
} from './order.schemas.js';
import { OrdersService } from './orders.service.js';
import {
  CurrentUser,
  RequirePermission,
  WritePermission,
} from '../auth/auth.decorators.js';

@WritePermission('order.create')
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly kitchen: KitchenService,
  ) {}

  @Get()
  async findAll(
    @Query({ schema: orderListQuerySchema }) query: OrderListQuery,
  ): Promise<ApiResponse<OrderSummaryDto[]>> {
    const { items, meta } = await this.orders.findAll(query);
    return ok(items, meta);
  }

  @Get(':id')
  async findOne(
    @Param('id', { schema: idParamSchema }) id: number,
  ): Promise<ApiResponse<OrderDetailDto>> {
    return ok(await this.orders.findOne(id));
  }

  @Post()
  async create(
    @Body({ schema: createOrderSchema }) body: CreateOrderInput,
  ): Promise<ApiResponse<OrderDetailDto>> {
    return ok(await this.orders.create(body));
  }

  @Patch(':id')
  async update(
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: updateOrderSchema }) body: UpdateOrderInput,
  ): Promise<ApiResponse<OrderDetailDto>> {
    return ok(await this.orders.update(id, body));
  }

  @Post(':id/items')
  async addItems(
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: addItemsSchema }) body: AddItemsInput,
  ): Promise<ApiResponse<OrderDetailDto>> {
    return ok(await this.orders.addItems(id, body));
  }

  @RequirePermission('order.void')
  @Post(':id/items/:orderItemId/void')
  @HttpCode(HttpStatus.OK)
  async voidItem(
    @Param('id', { schema: idParamSchema }) id: number,
    @Param('orderItemId', { schema: idParamSchema }) orderItemId: number,
    @Body({ schema: voidItemSchema }) body: VoidItemInput,
  ): Promise<ApiResponse<OrderDetailDto>> {
    return ok(await this.orders.voidItem(id, orderItemId, body));
  }

  @Post(':id/send-to-kitchen')
  @HttpCode(HttpStatus.OK)
  async sendToKitchen(
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: employeeActionSchema }) body: EmployeeActionInput,
  ): Promise<ApiResponse<OrderDetailDto>> {
    return ok(await this.kitchen.sendToKitchen(id, body.employeeId));
  }

  @Patch(':id/status')
  async changeStatus(
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: changeOrderStatusSchema }) body: ChangeOrderStatusInput,
    @CurrentUser() user: AuthUserDto,
  ): Promise<ApiResponse<OrderDetailDto>> {
    // Huỷ cả đơn nặng hơn huỷ một món nên cần cùng quyền order.void.
    if (
      body.status === 'CANCELLED' &&
      !user.permissions.includes('order.void')
    ) {
      throw new ForbiddenException('Bạn không có quyền huỷ đơn');
    }
    return ok(await this.orders.changeStatus(id, body));
  }
}

@WritePermission('kitchen.operate')
@Controller('kitchen')
export class KitchenController {
  constructor(private readonly kitchen: KitchenService) {}

  @Get('tickets')
  async tickets(
    @Query({ schema: kitchenQuerySchema }) query: KitchenQuery,
  ): Promise<ApiResponse<KitchenTicketDto[]>> {
    return ok(await this.kitchen.tickets(query));
  }

  @Patch('items/:orderItemId/status')
  @HttpCode(HttpStatus.NO_CONTENT)
  async updateItemStatus(
    @Param('orderItemId', { schema: idParamSchema }) orderItemId: number,
    @Body({ schema: kitchenItemStatusSchema }) body: KitchenItemStatusInput,
  ): Promise<void> {
    await this.kitchen.updateItemStatus(orderItemId, body);
  }

  @Post('tickets/:ticketId/complete')
  @HttpCode(HttpStatus.NO_CONTENT)
  async completeTicket(
    @Param('ticketId', { schema: idParamSchema }) ticketId: number,
  ): Promise<void> {
    await this.kitchen.completeTicket(ticketId);
  }
}
