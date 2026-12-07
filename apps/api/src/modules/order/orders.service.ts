import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { OrderDetailDto, OrderStatus } from '@restaurant-hub/shared';
import { generateDocumentNumber } from '../../common/document-number.js';
import { toSkipTake } from '../../common/pagination.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { dayRange } from '../reservation/reservations.js';
import { OrderLifecycleService } from './order-lifecycle.service.js';
import {
  ORDER_DETAIL_SHAPE,
  ORDER_SUMMARY_SHAPE,
  toOrderDetailDto,
  toOrderSummaryDto,
} from './order.mapper.js';
import { canChangeOrderStatus, EDITABLE_ORDER_STATUSES } from './order.rules.js';
import type {
  AddItemsInput,
  ChangeOrderStatusInput,
  CreateOrderInput,
  OrderListQuery,
  UpdateOrderInput,
  VoidItemInput,
} from './order.schemas.js';
import { OrderPricingService } from './order-pricing.service.js';

const ACTIVE_STATUSES: OrderStatus[] = ['OPEN', 'IN_PROGRESS', 'SERVED'];

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pricing: OrderPricingService,
    private readonly lifecycle: OrderLifecycleService,
  ) {}

  async findAll(query: OrderListQuery) {
    const where: Prisma.OrderWhereInput = {
      ...(query.branchId && { branchId: query.branchId }),
      ...(query.tableId && { tableId: query.tableId }),
      ...(query.customerId && { customerId: query.customerId }),
      ...(query.status && { status: query.status }),
      ...(query.active && { status: { in: ACTIVE_STATUSES } }),
      ...(query.date && { createdAt: dayRange(query.date) }),
      ...(query.q && { code: { contains: query.q, mode: 'insensitive' } }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        ...ORDER_SUMMARY_SHAPE,
        ...toSkipTake(query),
      }),
      this.prisma.order.count({ where }),
    ]);
    return {
      items: rows.map(toOrderSummaryDto),
      meta: { total, page: query.page, limit: query.limit },
    };
  }

  async findOne(id: number): Promise<OrderDetailDto> {
    const row = await this.prisma.order.findUnique({ where: { id }, ...ORDER_DETAIL_SHAPE });
    if (!row) throw new NotFoundException(`Order ${id} not found`);
    return toOrderDetailDto(row);
  }

  async create(input: CreateOrderInput): Promise<OrderDetailDto> {
    const { items, ...rest } = input;
    if (input.tableId) await this.assertTableFree(input.branchId, input.tableId);

    const orderId = await this.prisma.$transaction(async (tx) => {
      const lines = await this.pricing.priceLines(tx, input.branchId, items);
      const order = await tx.order.create({
        data: { ...rest, code: generateDocumentNumber('ORD'), status: 'OPEN' },
      });
      await this.pricing.createItems(tx, order.id, lines);
      await this.pricing.recalculate(tx, order.id);
      await this.lifecycle.log(tx, order.id, input.employeeId, null, 'OPEN');
      if (input.tableId) {
        await tx.restaurantTable.update({ where: { id: input.tableId }, data: { status: 'OCCUPIED' } });
      }
      return order.id;
    });
    return this.findOne(orderId);
  }

  async update(id: number, input: UpdateOrderInput): Promise<OrderDetailDto> {
    const order = await this.getEditable(id);
    if (input.tableId && input.tableId !== order.tableId) {
      await this.assertTableFree(order.branchId, input.tableId);
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.order.update({ where: { id }, data: input });
      if (input.tableId !== undefined && input.tableId !== order.tableId) {
        if (order.tableId) await this.lifecycle.releaseTable(tx, order.tableId, id);
        if (input.tableId) {
          await tx.restaurantTable.update({ where: { id: input.tableId }, data: { status: 'OCCUPIED' } });
        }
      }
    });
    return this.findOne(id);
  }

  async addItems(id: number, input: AddItemsInput): Promise<OrderDetailDto> {
    const order = await this.getEditable(id);
    await this.prisma.$transaction(async (tx) => {
      const lines = await this.pricing.priceLines(tx, order.branchId, input.items);
      await this.pricing.createItems(tx, id, lines);
      await this.pricing.recalculate(tx, id);
      if (order.status === 'SERVED') {
        await this.lifecycle.transition(tx, id, input.employeeId, 'SERVED', 'IN_PROGRESS');
      }
    });
    return this.findOne(id);
  }

  async voidItem(id: number, orderItemId: number, input: VoidItemInput): Promise<OrderDetailDto> {
    await this.getEditable(id);
    const item = await this.prisma.orderItem.findFirst({ where: { id: orderItemId, orderId: id } });
    if (!item) throw new NotFoundException(`Order item ${orderItemId} not found in order ${id}`);
    if (item.kitchenStatus === 'VOID') throw new BadRequestException('Item is already void');

    await this.prisma.$transaction(async (tx) => {
      await tx.orderItem.update({
        where: { id: orderItemId },
        data: { kitchenStatus: 'VOID', voidReason: input.reason },
      });
      await this.pricing.recalculate(tx, id);
    });
    return this.findOne(id);
  }

  async changeStatus(id: number, input: ChangeOrderStatusInput): Promise<OrderDetailDto> {
    const order = await this.getOrder(id);
    const from = order.status as OrderStatus;
    if (!canChangeOrderStatus(from, input.status)) {
      throw new BadRequestException(`Cannot change order from ${from} to ${input.status}`);
    }
    if (input.status === 'CANCELLED') {
      const paid = await this.prisma.payment.count({ where: { orderId: id, status: 'COMPLETED' } });
      if (paid) throw new BadRequestException('Refund payments before cancelling this order');
    }

    await this.prisma.$transaction(async (tx) => {
      await this.lifecycle.transition(tx, id, input.employeeId, from, input.status);
      if (input.status === 'CANCELLED') {
        await tx.order.update({ where: { id }, data: { closedAt: new Date() } });
        if (order.tableId) await this.lifecycle.releaseTable(tx, order.tableId, id);
      }
    });
    return this.findOne(id);
  }

  private async getOrder(id: number) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException(`Order ${id} not found`);
    return order;
  }

  private async getEditable(id: number) {
    const order = await this.getOrder(id);
    if (!EDITABLE_ORDER_STATUSES.includes(order.status as OrderStatus)) {
      throw new BadRequestException(`Order ${order.code} is ${order.status} and can no longer be changed`);
    }
    return order;
  }

  private async assertTableFree(branchId: number, tableId: number): Promise<void> {
    const table = await this.prisma.restaurantTable.findUnique({
      where: { id: tableId },
      include: {
        area: { select: { branchId: true } },
        orders: { where: { status: { in: ACTIVE_STATUSES } }, select: { code: true }, take: 1 },
      },
    });
    if (!table || table.area.branchId !== branchId) {
      throw new BadRequestException(`Table ${tableId} does not exist in this branch`);
    }
    if (table.orders.length) {
      throw new BadRequestException(`Table ${table.tableNumber} already has open order ${table.orders[0].code}`);
    }
  }
}
