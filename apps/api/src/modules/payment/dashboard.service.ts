import { Injectable } from '@nestjs/common';
import type { DashboardDto } from '@restaurant-hub/shared';
import { roundMoney, toNumber } from '../../common/money.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { isLowStock } from '../inventory/stock.rules.js';
import { dayRange } from '../reservation/reservations.js';
import type { DashboardQuery } from './payment.schemas.js';

const TOP_ITEMS_LIMIT = 5;

function localDate(now = new Date()): string {
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

/** Số liệu trong ngày của một chi nhánh. */
@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(query: DashboardQuery): Promise<DashboardDto> {
    const date = query.date ?? localDate();
    const range = dayRange(date);
    const branchId = query.branchId;
    const paidInRange = { branchId, status: 'PAID', closedAt: range };

    const [paidOrders, openOrders, tables, upcomingReservations, inventory, topItems] =
      await Promise.all([
        this.prisma.order.findMany({
          where: paidInRange,
          select: { totalAmount: true, guestCount: true, closedAt: true },
        }),
        this.prisma.order.count({
          where: { branchId, status: { in: ['OPEN', 'IN_PROGRESS', 'SERVED'] } },
        }),
        this.prisma.restaurantTable.groupBy({
          by: ['status'],
          where: { area: { branchId } },
          _count: { _all: true },
        }),
        this.prisma.reservation.count({
          where: {
            branchId,
            status: { in: ['PENDING', 'CONFIRMED'] },
            arrivalTime: { gte: new Date(), lt: range.lt },
          },
        }),
        this.prisma.inventory.findMany({
          where: { branchId },
          select: { quantityOnHand: true, minStock: true },
        }),
        this.prisma.orderItem.groupBy({
          by: ['itemId'],
          where: { kitchenStatus: { not: 'VOID' }, order: paidInRange },
          _sum: { quantity: true, lineTotal: true },
          orderBy: { _sum: { quantity: 'desc' } },
          take: TOP_ITEMS_LIMIT,
        }),
      ]);

    const itemNames = await this.prisma.menuItem.findMany({
      where: { id: { in: topItems.map((t) => t.itemId) } },
      select: { id: true, name: true },
    });
    const nameById = new Map(itemNames.map((i) => [i.id, i.name]));

    const revenue = paidOrders.reduce((sum, o) => sum + toNumber(o.totalAmount), 0);
    const byHour = new Map<number, number>();
    for (const order of paidOrders) {
      const hour = order.closedAt?.getHours() ?? 0;
      byHour.set(hour, (byHour.get(hour) ?? 0) + toNumber(order.totalAmount));
    }
    const lowStockItems = inventory.filter((i) =>
      isLowStock(toNumber(i.quantityOnHand), toNumber(i.minStock)),
    ).length;

    return {
      date,
      revenue,
      paidOrders: paidOrders.length,
      openOrders,
      guests: paidOrders.reduce((sum, o) => sum + o.guestCount, 0),
      averageTicket: paidOrders.length ? roundMoney(revenue / paidOrders.length) : 0,
      occupiedTables: tables.find((t) => t.status === 'OCCUPIED')?._count._all ?? 0,
      totalTables: tables.reduce((sum, t) => sum + t._count._all, 0),
      upcomingReservations,
      lowStockItems,
      topItems: topItems.map((t) => ({
        itemId: t.itemId,
        name: nameById.get(t.itemId) ?? `Item ${t.itemId}`,
        quantity: t._sum.quantity ?? 0,
        revenue: toNumber(t._sum.lineTotal),
      })),
      revenueByHour: [...byHour.entries()]
        .sort(([a], [b]) => a - b)
        .map(([hour, value]) => ({ hour, revenue: value })),
    };
  }
}
