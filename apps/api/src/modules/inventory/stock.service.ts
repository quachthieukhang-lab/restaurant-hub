import { Injectable } from '@nestjs/common';
import type { MovementType } from '@restaurant-hub/shared';
import type { Prisma } from '../../generated/prisma/client.js';
import { computeIngredientUsage, roundQuantity, type SoldLine } from './stock.rules.js';

type Tx = Prisma.TransactionClient;

export interface StockMovementInput {
  branchId: number;
  ingredientId: number;
  employeeId: number;
  movementType: MovementType;
  /** Dương = nhập, âm = xuất. */
  quantity: number;
  referenceType?: string;
  referenceId?: number;
  note?: string;
}

/**
 * Sổ kho: mọi thay đổi tồn kho đi qua đây để luôn có một dòng stock_movement (append-only)
 * đi kèm cập nhật inventory. Luôn chạy trong transaction của nghiệp vụ gọi tới.
 */
@Injectable()
export class StockService {
  async apply(tx: Tx, input: StockMovementInput): Promise<void> {
    const quantity = roundQuantity(input.quantity);
    await tx.inventory.upsert({
      where: {
        branchId_ingredientId: { branchId: input.branchId, ingredientId: input.ingredientId },
      },
      create: { branchId: input.branchId, ingredientId: input.ingredientId, quantityOnHand: quantity },
      update: { quantityOnHand: { increment: quantity } },
    });
    await tx.stockMovement.create({ data: { ...input, quantity } });
  }

  /** Trừ kho theo công thức cho các món vừa gửi bếp. */
  async consumeForSale(
    tx: Tx,
    params: { branchId: number; employeeId: number; orderId: number; lines: SoldLine[] },
  ): Promise<void> {
    if (!params.lines.length) return;
    const recipes = await tx.recipe.findMany({
      where: { itemId: { in: params.lines.map((l) => l.itemId) } },
    });
    const usage = computeIngredientUsage(
      recipes.map((r) => ({
        itemId: r.itemId,
        ingredientId: r.ingredientId,
        quantityRequired: r.quantityRequired.toNumber(),
        wasteRate: r.wasteRate.toNumber(),
      })),
      params.lines,
    );

    for (const [ingredientId, quantity] of usage) {
      await this.apply(tx, {
        branchId: params.branchId,
        ingredientId,
        employeeId: params.employeeId,
        movementType: 'SALE_OUT',
        quantity: -quantity,
        referenceType: 'ORDER',
        referenceId: params.orderId,
      });
    }
  }
}
