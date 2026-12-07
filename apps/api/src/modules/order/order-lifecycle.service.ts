import { Injectable } from '@nestjs/common';
import type { OrderStatus } from '@restaurant-hub/shared';
import type { Prisma } from '../../generated/prisma/client.js';

type Tx = Prisma.TransactionClient;

/** Ghi nhận chuyển trạng thái order (kèm order_status_log append-only) và trạng thái bàn. */
@Injectable()
export class OrderLifecycleService {
  async log(
    tx: Tx,
    orderId: number,
    employeeId: number,
    fromStatus: OrderStatus | null,
    toStatus: OrderStatus,
  ): Promise<void> {
    await tx.orderStatusLog.create({
      data: { orderId, changedById: employeeId, fromStatus, toStatus },
    });
  }

  async transition(
    tx: Tx,
    orderId: number,
    employeeId: number,
    from: OrderStatus,
    to: OrderStatus,
  ): Promise<void> {
    if (from === to) return;
    await tx.order.update({ where: { id: orderId }, data: { status: to } });
    await this.log(tx, orderId, employeeId, from, to);
  }

  /** Bàn chuyển sang CLEANING khi không còn order nào khác đang phục vụ. */
  async releaseTable(tx: Tx, tableId: number, closingOrderId: number): Promise<void> {
    const others = await tx.order.count({
      where: {
        tableId,
        id: { not: closingOrderId },
        status: { in: ['OPEN', 'IN_PROGRESS', 'SERVED'] },
      },
    });
    if (!others) {
      await tx.restaurantTable.update({ where: { id: tableId }, data: { status: 'CLEANING' } });
    }
  }
}
