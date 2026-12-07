import { Module } from '@nestjs/common';
import { CustomersController, CustomersService } from './customers.js';
import { ReservationsController, ReservationsService } from './reservations.js';
import { AreasController, AreasService, TablesController, TablesService } from './tables.js';

/** D2 - Table & Reservation: khách hàng, khu vực, bàn, đặt bàn. */
@Module({
  controllers: [CustomersController, AreasController, TablesController, ReservationsController],
  providers: [CustomersService, AreasService, TablesService, ReservationsService],
})
export class ReservationModule {}
