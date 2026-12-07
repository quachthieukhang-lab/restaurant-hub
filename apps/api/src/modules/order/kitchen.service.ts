import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { KitchenStatus, KitchenTicketDto, OrderDetailDto, OrderStatus } from '@restaurant-hub/shared';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { StockService } from '../inventory/stock.service.js';
import { OrderLifecycleService } from './order-lifecycle.service.js';
import { ORDER_ITEM_SHAPE, toOrderItemDto } from './order.mapper.js';
import { canAdvanceKitchenStatus } from './order.rules.js';
import type { KitchenItemStatusInput, KitchenQuery } from './order.schemas.js';
import { OrdersService } from './orders.service.js';

const TICKET_SHAPE = {
  include: {
    order: { select: { code: true, table: { select: { tableNumber: true } } } },
    items: { ...ORDER_ITEM_SHAPE, where: { kitchenStatus: { not: 'VOID' } }, orderBy: { id: 'asc' } },
  },
} as const;

@Injectable()
export class KitchenService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
    private readonly lifecycle: OrderLifecycleService,
    private readonly stock: StockService,
  ) {}

  /**
   * Gửi các món chưa gửi xuống bếp: gom theo trạm bếp thành ticket, trừ kho theo công thức,
   * chuyển order sang IN_PROGRESS.
   */
  async sendToKitchen(orderId: number, employeeId: number): Promise<OrderDetailDto> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: { where: { ticketId: null, kitchenStatus: 'PENDING' }, include: { item: true } } },
    });
    if (!order) throw new NotFoundException(`Order ${orderId} not found`);
    if (!['OPEN', 'IN_PROGRESS', 'SERVED'].includes(order.status)) {
      throw new BadRequestException(`Order ${order.code} is ${order.status}`);
    }
    if (!order.items.length) throw new BadRequestException('No new items to send to the kitchen');

    const byStation = new Map<string, typeof order.items>();
    for (const line of order.items) {
      byStation.set(line.item.kitchenStation, [...(byStation.get(line.item.kitchenStation) ?? []), line]);
    }

    await this.prisma.$transaction(async (tx) => {
      let ticketNumber = await tx.kitchenTicket.count({ where: { orderId } });
      for (const [station, lines] of byStation) {
        ticketNumber += 1;
        const ticket = await tx.kitchenTicket.create({
          data: { orderId, kitchenStation: station, ticketNumber },
        });
        await tx.orderItem.updateMany({
          where: { id: { in: lines.map((l) => l.id) } },
          data: { ticketId: ticket.id, kitchenStatus: 'SENT' },
        });
      }
      await this.stock.consumeForSale(tx, {
        branchId: order.branchId,
        employeeId,
        orderId,
        lines: order.items.map((l) => ({ itemId: l.itemId, quantity: l.quantity })),
      });
      await this.lifecycle.transition(tx, orderId, employeeId, order.status as OrderStatus, 'IN_PROGRESS');
    });
    return this.orders.findOne(orderId);
  }

  async tickets(query: KitchenQuery): Promise<KitchenTicketDto[]> {
    const rows = await this.prisma.kitchenTicket.findMany({
      where: {
        order: { branchId: query.branchId, status: { not: 'CANCELLED' } },
        ...(query.station && { kitchenStation: query.station }),
        ...(!query.includeCompleted && { completedAt: null }),
      },
      orderBy: { sentAt: 'asc' },
      ...TICKET_SHAPE,
    });
    return rows.map((row) => ({
      id: row.id,
      orderId: row.orderId,
      orderCode: row.order.code,
      tableNumber: row.order.table?.tableNumber ?? null,
      kitchenStation: row.kitchenStation,
      ticketNumber: row.ticketNumber,
      sentAt: row.sentAt.toISOString(),
      completedAt: row.completedAt?.toISOString() ?? null,
      items: row.items.map(toOrderItemDto),
    }));
  }

  async updateItemStatus(orderItemId: number, input: KitchenItemStatusInput): Promise<void> {
    const item = await this.prisma.orderItem.findUnique({ where: { id: orderItemId } });
    if (!item) throw new NotFoundException(`Order item ${orderItemId} not found`);
    if (!canAdvanceKitchenStatus(item.kitchenStatus as KitchenStatus, input.kitchenStatus)) {
      throw new BadRequestException(`Cannot move item from ${item.kitchenStatus} to ${input.kitchenStatus}`);
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.orderItem.update({ where: { id: orderItemId }, data: { kitchenStatus: input.kitchenStatus } });
      if (item.ticketId) await this.completeTicketIfDone(tx, item.ticketId);
    });
  }

  /** Bếp báo xong cả ticket: mọi món chưa xong chuyển READY. */
  async completeTicket(ticketId: number): Promise<void> {
    const ticket = await this.prisma.kitchenTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException(`Kitchen ticket ${ticketId} not found`);
    await this.prisma.$transaction(async (tx) => {
      await tx.orderItem.updateMany({
        where: { ticketId, kitchenStatus: { in: ['SENT', 'PREPARING'] } },
        data: { kitchenStatus: 'READY' },
      });
      await tx.kitchenTicket.update({ where: { id: ticketId }, data: { completedAt: new Date() } });
    });
  }

  private async completeTicketIfDone(
    tx: Prisma.TransactionClient,
    ticketId: number,
  ): Promise<void> {
    const pending = await tx.orderItem.count({
      where: { ticketId, kitchenStatus: { in: ['SENT', 'PREPARING'] } },
    });
    if (!pending) {
      await tx.kitchenTicket.updateMany({
        where: { id: ticketId, completedAt: null },
        data: { completedAt: new Date() },
      });
    }
  }
}
