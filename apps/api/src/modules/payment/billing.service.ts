import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { InvoiceDto, LoyaltyTransactionDto, PaymentDto, PaymentStatus } from '@restaurant-hub/shared';
import { generateDocumentNumber } from '../../common/document-number.js';
import { toNumber } from '../../common/money.js';
import { toSkipTake } from '../../common/pagination.js';
import type { Invoice, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { dayRange } from '../reservation/reservations.js';
import type { CreateInvoiceInput, CreateRefundInput, PaymentListQuery } from './payment.schemas.js';

const PAYMENT_SHAPE = {
  include: {
    method: { select: { name: true } },
    employee: { select: { fullName: true } },
    refunds: { select: { amount: true } },
  },
} as const;
type PaymentRow = Prisma.PaymentGetPayload<typeof PAYMENT_SHAPE>;

function toPaymentDto(row: PaymentRow): PaymentDto {
  return {
    id: row.id,
    orderId: row.orderId,
    methodId: row.methodId,
    methodName: row.method.name,
    employeeId: row.employeeId,
    employeeName: row.employee.fullName,
    amount: toNumber(row.amount),
    tipAmount: toNumber(row.tipAmount),
    refundedAmount: row.refunds.reduce((sum, r) => sum + toNumber(r.amount), 0),
    transactionRef: row.transactionRef,
    status: row.status as PaymentStatus,
    paidAt: row.paidAt?.toISOString() ?? null,
  };
}

function toInvoiceDto(row: Invoice): InvoiceDto {
  return {
    id: row.id,
    orderId: row.orderId,
    invoiceNumber: row.invoiceNumber,
    taxCode: row.taxCode,
    companyName: row.companyName,
    vatAmount: toNumber(row.vatAmount),
    issuedAt: row.issuedAt.toISOString(),
  };
}

/** Lịch sử thanh toán, hoàn tiền, hóa đơn VAT, điểm thưởng. */
@Injectable()
export class BillingService {
  constructor(private readonly prisma: PrismaService) {}

  async payments(query: PaymentListQuery) {
    const where: Prisma.PaymentWhereInput = {
      ...(query.orderId && { orderId: query.orderId }),
      ...(query.branchId && { order: { branchId: query.branchId } }),
      ...(query.date && { paidAt: dayRange(query.date) }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        orderBy: { id: 'desc' },
        ...PAYMENT_SHAPE,
        ...toSkipTake(query),
      }),
      this.prisma.payment.count({ where }),
    ]);
    return { items: rows.map(toPaymentDto), meta: { total, page: query.page, limit: query.limit } };
  }

  /** Hoàn tiền một phần hoặc toàn bộ; không vượt số đã thu trừ số đã hoàn. */
  async refund(paymentId: number, input: CreateRefundInput): Promise<PaymentDto> {
    const payment = await this.prisma.payment.findUnique({ where: { id: paymentId }, ...PAYMENT_SHAPE });
    if (!payment) throw new NotFoundException(`Payment ${paymentId} not found`);
    if (payment.status !== 'COMPLETED') throw new BadRequestException(`Payment is ${payment.status}`);

    const dto = toPaymentDto(payment);
    const refundable = dto.amount - dto.refundedAmount;
    if (input.amount > refundable) {
      throw new BadRequestException(`Refund exceeds refundable amount (${refundable})`);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.refund.create({ data: { ...input, paymentId } });
      if (input.amount === refundable) {
        await tx.payment.update({ where: { id: paymentId }, data: { status: 'REFUNDED' } });
      }
    });
    const updated = await this.prisma.payment.findUniqueOrThrow({ where: { id: paymentId }, ...PAYMENT_SHAPE });
    return toPaymentDto(updated);
  }

  async issueInvoice(orderId: number, input: CreateInvoiceInput): Promise<InvoiceDto> {
    const order = await this.prisma.order.findUnique({ where: { id: orderId }, include: { invoice: true } });
    if (!order) throw new NotFoundException(`Order ${orderId} not found`);
    if (order.status !== 'PAID') throw new BadRequestException('Invoices are issued for paid orders only');
    if (order.invoice) throw new ConflictException(`Order already has invoice ${order.invoice.invoiceNumber}`);

    const row = await this.prisma.invoice.create({
      data: {
        orderId,
        invoiceNumber: generateDocumentNumber('INV'),
        taxCode: input.taxCode ?? null,
        companyName: input.companyName ?? null,
        vatAmount: order.taxAmount,
      },
    });
    return toInvoiceDto(row);
  }

  async invoice(id: number): Promise<InvoiceDto> {
    const row = await this.prisma.invoice.findUnique({ where: { id } });
    if (!row) throw new NotFoundException(`Invoice ${id} not found`);
    return toInvoiceDto(row);
  }

  async loyalty(customerId: number): Promise<LoyaltyTransactionDto[]> {
    const rows = await this.prisma.loyaltyTransaction.findMany({
      where: { customerId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
  }
}
