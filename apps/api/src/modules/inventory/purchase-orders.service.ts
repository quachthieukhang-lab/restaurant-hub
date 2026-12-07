import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { PurchaseOrderDto } from '@restaurant-hub/shared';
import { roundMoney } from '../../common/money.js';
import { toSkipTake } from '../../common/pagination.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type {
  CreatePurchaseOrderInput,
  PurchaseListQuery,
  PurchaseStatusInput,
  ReceivePurchaseInput,
} from './inventory.schemas.js';
import { generateDocumentNumber } from '../../common/document-number.js';
import {
  PO_SHAPE,
  type PurchaseRow,
  toPurchaseDto,
} from './purchase-order.mapper.js';
import { StockService } from './stock.service.js';

@Injectable()
export class PurchaseOrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stock: StockService,
  ) {}

  async findAll(query: PurchaseListQuery) {
    const where: Prisma.PurchaseOrderWhereInput = {
      ...(query.branchId && { branchId: query.branchId }),
      ...(query.supplierId && { supplierId: query.supplierId }),
      ...(query.status && { status: query.status }),
      ...(query.q && { poNumber: { contains: query.q, mode: 'insensitive' } }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.purchaseOrder.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        ...PO_SHAPE,
        ...toSkipTake(query),
      }),
      this.prisma.purchaseOrder.count({ where }),
    ]);
    return {
      items: rows.map(toPurchaseDto),
      meta: { total, page: query.page, limit: query.limit },
    };
  }

  async findOne(id: number): Promise<PurchaseOrderDto> {
    return toPurchaseDto(await this.getRow(id));
  }

  async create(input: CreatePurchaseOrderInput): Promise<PurchaseOrderDto> {
    const { items, expectedDate, ...rest } = input;
    const totalAmount = roundMoney(
      items.reduce((sum, item) => sum + item.quantityOrdered * item.unitPrice, 0),
    );
    const row = await this.prisma.purchaseOrder.create({
      data: {
        ...rest,
        poNumber: generateDocumentNumber('PO'),
        expectedDate: expectedDate ? new Date(expectedDate) : null,
        totalAmount,
        items: { create: items },
      },
      ...PO_SHAPE,
    });
    return toPurchaseDto(row);
  }

  async changeStatus(id: number, input: PurchaseStatusInput): Promise<PurchaseOrderDto> {
    const current = await this.getRow(id);
    const allowedFrom = input.status === 'SUBMITTED' ? ['DRAFT'] : ['DRAFT', 'SUBMITTED'];
    if (!allowedFrom.includes(current.status)) {
      throw new BadRequestException(
        `Cannot change purchase order from ${current.status} to ${input.status}`,
      );
    }
    const row = await this.prisma.purchaseOrder.update({
      where: { id },
      data: { status: input.status },
      ...PO_SHAPE,
    });
    return toPurchaseDto(row);
  }

  /** Nhận hàng: ghi số lượng thực nhận, nhập kho, đóng PO. */
  async receive(id: number, input: ReceivePurchaseInput): Promise<PurchaseOrderDto> {
    const current = await this.getRow(id);
    if (current.status !== 'SUBMITTED') {
      throw new BadRequestException('Only submitted purchase orders can be received');
    }
    const ordered = new Set(current.items.map((item) => item.ingredientId));
    const unknown = input.items.find((item) => !ordered.has(item.ingredientId));
    if (unknown) {
      throw new BadRequestException(
        `Ingredient ${unknown.ingredientId} is not in this purchase order`,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      for (const item of input.items) {
        await tx.purchaseItem.update({
          where: { purchaseId_ingredientId: { purchaseId: id, ingredientId: item.ingredientId } },
          data: {
            quantityReceived: item.quantityReceived,
            expiryDate: item.expiryDate ? new Date(item.expiryDate) : null,
          },
        });
        if (item.quantityReceived > 0) {
          await this.stock.apply(tx, {
            branchId: current.branchId,
            ingredientId: item.ingredientId,
            employeeId: input.employeeId,
            movementType: 'PURCHASE_IN',
            quantity: item.quantityReceived,
            referenceType: 'PURCHASE_ORDER',
            referenceId: id,
          });
        }
      }
      await tx.purchaseOrder.update({
        where: { id },
        data: { status: 'RECEIVED', receivedAt: new Date() },
      });
    });
    return this.findOne(id);
  }

  private async getRow(id: number): Promise<PurchaseRow> {
    const row = await this.prisma.purchaseOrder.findUnique({ where: { id }, ...PO_SHAPE });
    if (!row) throw new NotFoundException(`Purchase order ${id} not found`);
    return row;
  }
}
