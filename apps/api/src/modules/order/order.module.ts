import { Module } from '@nestjs/common';
import { InventoryModule } from '../inventory/inventory.module.js';
import { KitchenService } from './kitchen.service.js';
import { OrderLifecycleService } from './order-lifecycle.service.js';
import { OrderPricingService } from './order-pricing.service.js';
import { KitchenController, OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

/** D4 - Order & Kitchen: order, dòng món, gửi bếp, màn hình bếp, log trạng thái. */
@Module({
  imports: [InventoryModule],
  controllers: [OrdersController, KitchenController],
  providers: [OrdersService, OrderPricingService, OrderLifecycleService, KitchenService],
  exports: [OrdersService, OrderPricingService, OrderLifecycleService],
})
export class OrderModule {}
