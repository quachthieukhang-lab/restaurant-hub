import { Module } from '@nestjs/common';
import {
  IngredientsController,
  IngredientsService,
  SuppliersController,
  SuppliersService,
} from './catalog.js';
import { InventoryController } from './inventory.controller.js';
import { InventoryService } from './inventory.service.js';
import { PurchaseOrdersController } from './purchase-orders.controller.js';
import { PurchaseOrdersService } from './purchase-orders.service.js';
import { StockService } from './stock.service.js';

/** D6 - Inventory & Purchasing: nguyên liệu, nhà cung cấp, tồn kho, công thức, nhập hàng. */
@Module({
  controllers: [
    IngredientsController,
    SuppliersController,
    InventoryController,
    PurchaseOrdersController,
  ],
  providers: [
    IngredientsService,
    SuppliersService,
    InventoryService,
    PurchaseOrdersService,
    StockService,
  ],
  exports: [StockService],
})
export class InventoryModule {}
