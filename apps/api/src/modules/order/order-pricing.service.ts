import { BadRequestException, Injectable } from '@nestjs/common';
import type { OrderType } from '@restaurant-hub/shared';
import { toNumber } from '../../common/money.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type { OrderLineInput } from './order.schemas.js';
import {
  calculateTotals,
  DEFAULT_PRICING_RATES,
  lineTotal,
  type PricingRates,
  validateModifierSelection,
} from './order.rules.js';

type Tx = Prisma.TransactionClient;

export interface PricedLine {
  itemId: number;
  quantity: number;
  note?: string;
  unitPrice: number;
  lineTotal: number;
  modifiers: { optionId: number; extraPrice: number }[];
}

function readRate(value: string | undefined, fallback: number): number {
  if (value === undefined || value === '') return fallback;
  const rate = Number(value);
  if (!Number.isFinite(rate) || rate < 0 || rate > 1) {
    throw new Error(`Invalid pricing rate: "${value}" (expected 0..1)`);
  }
  return rate;
}

/** Định giá dòng món và tính lại tổng tiền order. Giá luôn lấy từ DB, không tin client. */
@Injectable()
export class OrderPricingService {
  readonly rates: PricingRates = {
    serviceChargeRate: readRate(
      process.env.ORDER_SERVICE_CHARGE_RATE,
      DEFAULT_PRICING_RATES.serviceChargeRate,
    ),
    vatRate: readRate(process.env.ORDER_VAT_RATE, DEFAULT_PRICING_RATES.vatRate),
  };

  async priceLines(tx: Tx, branchId: number, lines: OrderLineInput[]): Promise<PricedLine[]> {
    if (!lines.length) return [];
    const itemIds = [...new Set(lines.map((l) => l.itemId))];
    const items = await tx.menuItem.findMany({
      where: { id: { in: itemIds } },
      include: {
        branches: { where: { branchId } },
        modifierGroups: { include: { group: { include: { options: true } } } },
      },
    });
    const byId = new Map(items.map((item) => [item.id, item]));

    return lines.map((line) => {
      const item = byId.get(line.itemId);
      const branchSetting = item?.branches[0];
      if (!item || !item.isActive || branchSetting?.isAvailable === false) {
        throw new BadRequestException(`Menu item ${line.itemId} is not available`);
      }

      const groups = item.modifierGroups.map(({ group }) => ({
        id: group.id,
        name: group.name,
        minSelect: group.minSelect,
        maxSelect: group.maxSelect,
        optionIds: group.options.map((o) => o.id),
      }));
      const error = validateModifierSelection(groups, line.optionIds);
      if (error) throw new BadRequestException(`${item.name}: ${error}`);

      const options = item.modifierGroups.flatMap(({ group }) => group.options);
      const modifiers = line.optionIds.map((optionId) => ({
        optionId,
        extraPrice: toNumber(options.find((o) => o.id === optionId)?.extraPrice),
      }));
      const basePrice = branchSetting?.priceOverride
        ? toNumber(branchSetting.priceOverride)
        : toNumber(item.basePrice);
      const unitPrice = basePrice + modifiers.reduce((sum, m) => sum + m.extraPrice, 0);

      return {
        itemId: item.id,
        quantity: line.quantity,
        note: line.note,
        unitPrice,
        lineTotal: lineTotal(unitPrice, line.quantity),
        modifiers,
      };
    });
  }

  async createItems(tx: Tx, orderId: number, lines: PricedLine[]): Promise<void> {
    for (const { modifiers, ...line } of lines) {
      await tx.orderItem.create({
        data: { ...line, orderId, modifiers: { create: modifiers } },
      });
    }
  }

  /** Tính lại subtotal/phí/thuế/tổng từ các dòng chưa hủy và khuyến mãi đã áp. */
  async recalculate(tx: Tx, orderId: number): Promise<void> {
    const order = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: {
        items: { where: { kitchenStatus: { not: 'VOID' } }, select: { lineTotal: true } },
        promotions: { select: { discountApplied: true } },
      },
    });
    const totals = calculateTotals(
      order.items.map((i) => toNumber(i.lineTotal)),
      order.promotions.reduce((sum, p) => sum + toNumber(p.discountApplied), 0),
      order.orderType as OrderType,
      this.rates,
    );
    await tx.order.update({ where: { id: orderId }, data: totals });
  }
}
