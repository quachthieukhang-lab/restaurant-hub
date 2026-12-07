import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { IdentityModule } from './modules/identity/identity.module.js';
import { InventoryModule } from './modules/inventory/inventory.module.js';
import { MenuModule } from './modules/menu/menu.module.js';
import { OrderModule } from './modules/order/order.module.js';
import { PaymentModule } from './modules/payment/payment.module.js';
import { ReservationModule } from './modules/reservation/reservation.module.js';
import { PublicModule } from './modules/public/public.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [
    PrismaModule,
    HealthModule,
    AuthModule,
    IdentityModule,
    ReservationModule,
    MenuModule,
    OrderModule,
    PaymentModule,
    InventoryModule,
    PublicModule,
  ],
})
export class AppModule {}
