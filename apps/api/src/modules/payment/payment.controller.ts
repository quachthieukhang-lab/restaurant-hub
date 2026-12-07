import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import type {
  ApiResponse,
  AuthUserDto,
  DashboardDto,
  InvoiceDto,
  LoyaltyTransactionDto,
  OrderDetailDto,
  PaymentDto,
} from '@restaurant-hub/shared';
import { ok } from '../../common/api-response.js';
import { idParamSchema } from '../../common/pagination.js';
import { BillingService } from './billing.service.js';
import { CheckoutService } from './checkout.service.js';
import { DashboardService } from './dashboard.service.js';
import {
  type ApplyPromotionInput,
  applyPromotionSchema,
  type CreateInvoiceInput,
  createInvoiceSchema,
  type CreatePaymentInput,
  createPaymentSchema,
  type CreateRefundInput,
  createRefundSchema,
  type DashboardQuery,
  dashboardQuerySchema,
  type PaymentListQuery,
  paymentListQuerySchema,
} from './payment.schemas.js';
import {
  CurrentUser,
  RequirePermission,
  WritePermission,
} from '../auth/auth.decorators.js';

@WritePermission('payment.collect')
@Controller('orders/:orderId')
export class OrderCheckoutController {
  constructor(
    private readonly checkout: CheckoutService,
    private readonly billing: BillingService,
  ) {}

  @Post('promotions')
  @HttpCode(HttpStatus.OK)
  async applyPromotion(
    @Param('orderId', { schema: idParamSchema }) orderId: number,
    @Body({ schema: applyPromotionSchema }) body: ApplyPromotionInput,
  ): Promise<ApiResponse<OrderDetailDto>> {
    return ok(await this.checkout.applyPromotion(orderId, body));
  }

  @Delete('promotions/:promotionId')
  async removePromotion(
    @Param('orderId', { schema: idParamSchema }) orderId: number,
    @Param('promotionId', { schema: idParamSchema }) promotionId: number,
  ): Promise<ApiResponse<OrderDetailDto>> {
    return ok(await this.checkout.removePromotion(orderId, promotionId));
  }

  @Post('payments')
  async pay(
    @Param('orderId', { schema: idParamSchema }) orderId: number,
    @Body({ schema: createPaymentSchema }) body: CreatePaymentInput,
  ): Promise<ApiResponse<OrderDetailDto>> {
    return ok(await this.checkout.pay(orderId, body));
  }

  @Post('invoice')
  async issueInvoice(
    @Param('orderId', { schema: idParamSchema }) orderId: number,
    @Body({ schema: createInvoiceSchema }) body: CreateInvoiceInput,
  ): Promise<ApiResponse<InvoiceDto>> {
    return ok(await this.billing.issueInvoice(orderId, body));
  }
}

@Controller()
export class BillingController {
  constructor(
    private readonly billing: BillingService,
    private readonly dashboard: DashboardService,
  ) {}

  @Get('payments')
  async payments(
    @Query({ schema: paymentListQuerySchema }) query: PaymentListQuery,
  ): Promise<ApiResponse<PaymentDto[]>> {
    const { items, meta } = await this.billing.payments(query);
    return ok(items, meta);
  }

  @RequirePermission('payment.refund')
  @Post('payments/:id/refunds')
  async refund(
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: createRefundSchema }) body: CreateRefundInput,
    @CurrentUser() user: AuthUserDto,
  ): Promise<ApiResponse<PaymentDto>> {
    // Người duyệt hoàn tiền là người đăng nhập, không lấy từ client.
    return ok(
      await this.billing.refund(id, { ...body, approvedById: user.id }),
    );
  }

  @Get('invoices/:id')
  async invoice(
    @Param('id', { schema: idParamSchema }) id: number,
  ): Promise<ApiResponse<InvoiceDto>> {
    return ok(await this.billing.invoice(id));
  }

  @Get('customers/:id/loyalty')
  async loyalty(
    @Param('id', { schema: idParamSchema }) id: number,
  ): Promise<ApiResponse<LoyaltyTransactionDto[]>> {
    return ok(await this.billing.loyalty(id));
  }

  @RequirePermission('report.view')
  @Get('dashboard')
  async summary(
    @Query({ schema: dashboardQuerySchema }) query: DashboardQuery,
  ): Promise<ApiResponse<DashboardDto>> {
    return ok(await this.dashboard.summary(query));
  }
}
