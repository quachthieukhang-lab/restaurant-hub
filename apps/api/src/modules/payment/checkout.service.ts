import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { DiscountType, OrderDetailDto, OrderStatus } from '@restaurant-hub/shared';
import { toNumber } from '../../common/money.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { OrderLifecycleService } from '../order/order-lifecycle.service.js';
import { OrderPricingService } from '../order/order-pricing.service.js';
import { OrdersService } from '../order/orders.service.js';
import { computeDiscount, discountBase, loyaltyPointsFor, promotionIneligibility } from './payment.rules.js';
import type { ApplyPromotionInput, CreatePaymentInput } from './payment.schemas.js';

const PAYABLE_STATUSES: OrderStatus[] = ['OPEN', 'IN_PROGRESS', 'SERVED'];

/** Khuyến mãi và thanh toán order. Order chuyển PAID khi đã thu đủ tổng tiền. */
@Injectable()
export class CheckoutService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
    private readonly pricing: OrderPricingService,
    private readonly lifecycle: OrderLifecycleService,
  ) {}

  async applyPromotion(orderId: number, input: ApplyPromotionInput): Promise<OrderDetailDto> {
    const order = await this.orders.findOne(orderId);
    this.assertPayable(order.status);

    const promo = await this.prisma.promotion.findUnique({
      where: { code: input.code },
      include: { items: { select: { itemId: true } } },
    });
    if (!promo) throw new NotFoundException(`Promotion ${input.code} not found`);
    if (order.promotions.some((p) => p.promotionId === promo.id)) {
      throw new BadRequestException('Promotion already applied to this order');
    }

    const rule = {
      ...promo,
      discountType: promo.discountType as DiscountType,
      discountValue: toNumber(promo.discountValue),
      minOrderAmount: toNumber(promo.minOrderAmount),
      maxDiscount: promo.maxDiscount === null ? null : toNumber(promo.maxDiscount),
    };
    const reason = promotionIneligibility(rule, order.subtotal);
    if (reason) throw new BadRequestException(reason);

    // Khuyến mãi giới hạn món chỉ giảm trên các món đó.
    const base = discountBase(order.subtotal, order.items, promo.items.map((i) => i.itemId));
    if (base === 0) throw new BadRequestException('Order has no items covered by this promotion');

    const remaining = order.subtotal - order.discountAmount;
    const discountApplied = Math.min(computeDiscount(rule, base), remaining);
    await this.prisma.$transaction(async (tx) => {
      await tx.orderPromotion.create({ data: { orderId, promotionId: promo.id, discountApplied } });
      await tx.promotion.update({ where: { id: promo.id }, data: { usedCount: { increment: 1 } } });
      await this.pricing.recalculate(tx, orderId);
    });
    return this.orders.findOne(orderId);
  }

  async removePromotion(orderId: number, promotionId: number): Promise<OrderDetailDto> {
    const order = await this.orders.findOne(orderId);
    this.assertPayable(order.status);
    await this.prisma.$transaction(async (tx) => {
      await tx.orderPromotion.delete({ where: { orderId_promotionId: { orderId, promotionId } } });
      await tx.promotion.update({ where: { id: promotionId }, data: { usedCount: { decrement: 1 } } });
      await this.pricing.recalculate(tx, orderId);
    });
    return this.orders.findOne(orderId);
  }

  async pay(orderId: number, input: CreatePaymentInput): Promise<OrderDetailDto> {
    const order = await this.orders.findOne(orderId);
    this.assertPayable(order.status);
    if (order.items.every((i) => i.kitchenStatus === 'VOID')) {
      throw new BadRequestException('Order has no items to pay for');
    }
    if (input.amount > order.balanceDue) {
      throw new BadRequestException(`Amount exceeds balance due (${order.balanceDue})`);
    }

    const fullyPaid = input.amount === order.balanceDue;
    await this.prisma.$transaction(async (tx) => {
      await tx.payment.create({
        data: { ...input, orderId, status: 'COMPLETED', paidAt: new Date() },
      });
      if (!fullyPaid) return;

      await this.lifecycle.transition(tx, orderId, input.employeeId, order.status, 'PAID');
      await tx.order.update({ where: { id: orderId }, data: { closedAt: new Date() } });
      if (order.tableId) await this.lifecycle.releaseTable(tx, order.tableId, orderId);

      const points = loyaltyPointsFor(order.totalAmount);
      if (order.customerId && points > 0) {
        await tx.loyaltyTransaction.create({
          data: { customerId: order.customerId, orderId, points, txType: 'EARN' },
        });
        await tx.customer.update({
          where: { id: order.customerId },
          data: { loyaltyPoints: { increment: points } },
        });
      }
    });
    return this.orders.findOne(orderId);
  }

  private assertPayable(status: OrderStatus): void {
    if (!PAYABLE_STATUSES.includes(status)) {
      throw new BadRequestException(`Order is ${status}`);
    }
  }
}
