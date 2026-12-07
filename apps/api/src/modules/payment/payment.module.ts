import { Module } from '@nestjs/common';
import { OrderModule } from '../order/order.module.js';
import { BillingService } from './billing.service.js';
import {
  PaymentMethodsController,
  PaymentMethodsService,
  PromotionsController,
  PromotionsService,
} from './catalog.js';
import { CheckoutService } from './checkout.service.js';
import { DashboardService } from './dashboard.service.js';
import { BillingController, OrderCheckoutController } from './payment.controller.js';

/** D5 - Payment & Promotion: thanh toán, khuyến mãi, hoàn tiền, hóa đơn, điểm thưởng, dashboard. */
@Module({
  imports: [OrderModule],
  controllers: [
    PaymentMethodsController,
    PromotionsController,
    OrderCheckoutController,
    BillingController,
  ],
  providers: [
    PaymentMethodsService,
    PromotionsService,
    CheckoutService,
    BillingService,
    DashboardService,
  ],
})
export class PaymentModule {}
