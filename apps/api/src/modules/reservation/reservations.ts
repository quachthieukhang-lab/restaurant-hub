import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Injectable,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import type {
  ApiResponse,
  ReservationDto,
  ReservationStatus,
} from '@restaurant-hub/shared';
import { ok } from '../../common/api-response.js';
import { toNumber } from '../../common/money.js';
import { idParamSchema, toSkipTake } from '../../common/pagination.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  ACTIVE_RESERVATION_STATUSES,
  canTransitionReservation,
  RESERVATION_SLOT_MINUTES,
} from './reservation.rules.js';
import {
  type ChangeReservationStatusInput,
  changeReservationStatusSchema,
  type CreateReservationInput,
  createReservationSchema,
  type ReservationListQuery,
  reservationListQuerySchema,
  type UpdateReservationInput,
  updateReservationSchema,
} from './reservation.schemas.js';
import { WritePermission } from '../auth/auth.decorators.js';

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

const RESERVATION_SHAPE = {
  include: {
    customer: { select: { fullName: true, phone: true } },
    tables: { select: { table: { select: { id: true, tableNumber: true } } } },
  },
} as const;
type ReservationRow = Prisma.ReservationGetPayload<typeof RESERVATION_SHAPE>;

function toReservationDto(row: ReservationRow): ReservationDto {
  return {
    id: row.id,
    branchId: row.branchId,
    customerId: row.customerId,
    customerName: row.customer.fullName,
    customerPhone: row.customer.phone,
    confirmedById: row.confirmedById,
    arrivalTime: row.arrivalTime.toISOString(),
    guestCount: row.guestCount,
    depositAmount: toNumber(row.depositAmount),
    specialRequest: row.specialRequest,
    status: row.status as ReservationStatus,
    tables: row.tables.map(({ table }) => table),
    createdAt: row.createdAt.toISOString(),
  };
}

/** Khoảng một ngày địa phương của chuỗi YYYY-MM-DD. */
export function dayRange(date: string): { gte: Date; lt: Date } {
  const start = new Date(`${date}T00:00:00`);
  return { gte: start, lt: new Date(start.getTime() + DAY_MS) };
}

@Injectable()
export class ReservationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ReservationListQuery) {
    const where: Prisma.ReservationWhereInput = {
      ...(query.branchId && { branchId: query.branchId }),
      ...(query.status && { status: query.status }),
      ...(query.date && { arrivalTime: dayRange(query.date) }),
      ...(query.q && {
        customer: {
          OR: [
            { fullName: { contains: query.q, mode: 'insensitive' } },
            { phone: { contains: query.q } },
          ],
        },
      }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.reservation.findMany({
        where,
        orderBy: { arrivalTime: 'asc' },
        ...RESERVATION_SHAPE,
        ...toSkipTake(query),
      }),
      this.prisma.reservation.count({ where }),
    ]);
    return {
      items: rows.map(toReservationDto),
      meta: { total, page: query.page, limit: query.limit },
    };
  }

  async findOne(id: number): Promise<ReservationDto> {
    const row = await this.prisma.reservation.findUnique({
      where: { id },
      ...RESERVATION_SHAPE,
    });
    if (!row) throw new NotFoundException(`Reservation ${id} not found`);
    return toReservationDto(row);
  }

  async create(input: CreateReservationInput): Promise<ReservationDto> {
    const { tableIds, arrivalTime, ...rest } = input;
    const arrival = new Date(arrivalTime);
    await this.assertTablesFree(input.branchId, tableIds, arrival);

    const row = await this.prisma.reservation.create({
      data: {
        ...rest,
        arrivalTime: arrival,
        tables: { create: tableIds.map((tableId) => ({ tableId })) },
      },
      ...RESERVATION_SHAPE,
    });
    return toReservationDto(row);
  }

  async update(
    id: number,
    input: UpdateReservationInput,
  ): Promise<ReservationDto> {
    const current = await this.prisma.reservation.findUnique({
      where: { id },
      include: { tables: true },
    });
    if (!current) throw new NotFoundException(`Reservation ${id} not found`);

    const { tableIds, arrivalTime, ...rest } = input;
    const arrival = arrivalTime ? new Date(arrivalTime) : current.arrivalTime;
    const nextTableIds = tableIds ?? current.tables.map((t) => t.tableId);
    await this.assertTablesFree(current.branchId, nextTableIds, arrival, id);

    const row = await this.prisma.reservation.update({
      where: { id },
      data: {
        ...rest,
        arrivalTime: arrival,
        ...(tableIds && {
          tables: {
            deleteMany: {},
            create: tableIds.map((tableId) => ({ tableId })),
          },
        }),
      },
      ...RESERVATION_SHAPE,
    });
    return toReservationDto(row);
  }

  async changeStatus(
    id: number,
    input: ChangeReservationStatusInput,
  ): Promise<ReservationDto> {
    const current = await this.prisma.reservation.findUnique({
      where: { id },
      include: { tables: true },
    });
    if (!current) throw new NotFoundException(`Reservation ${id} not found`);

    const from = current.status as ReservationStatus;
    if (!canTransitionReservation(from, input.status)) {
      throw new BadRequestException(
        `Cannot change reservation from ${from} to ${input.status}`,
      );
    }
    if (input.status === 'CONFIRMED' && !input.employeeId) {
      throw new BadRequestException(
        'employeeId is required to confirm a reservation',
      );
    }

    const tableIds = current.tables.map((t) => t.tableId);
    const row = await this.prisma.$transaction(async (tx) => {
      if (input.status === 'SEATED' && tableIds.length) {
        await tx.restaurantTable.updateMany({
          where: { id: { in: tableIds } },
          data: { status: 'OCCUPIED' },
        });
      }
      return tx.reservation.update({
        where: { id },
        data: {
          status: input.status,
          ...(input.status === 'CONFIRMED' && {
            confirmedById: input.employeeId,
          }),
        },
        ...RESERVATION_SHAPE,
      });
    });
    return toReservationDto(row);
  }

  /** Bàn phải thuộc chi nhánh và không trùng lượt đặt còn hiệu lực trong cùng khung giờ. */
  private async assertTablesFree(
    branchId: number,
    tableIds: number[],
    arrival: Date,
    excludeReservationId?: number,
  ): Promise<void> {
    if (!tableIds.length) return;

    const tables = await this.prisma.restaurantTable.findMany({
      where: { id: { in: tableIds } },
      select: { id: true, area: { select: { branchId: true } } },
    });
    const allInBranch =
      tables.length === new Set(tableIds).size &&
      tables.every((t) => t.area.branchId === branchId);
    if (!allInBranch) {
      throw new BadRequestException('Some tables do not exist in this branch');
    }

    const slot = RESERVATION_SLOT_MINUTES * MINUTE_MS;
    const clash = await this.prisma.reservation.findFirst({
      where: {
        ...(excludeReservationId && { id: { not: excludeReservationId } }),
        status: { in: [...ACTIVE_RESERVATION_STATUSES] },
        arrivalTime: {
          gt: new Date(arrival.getTime() - slot),
          lt: new Date(arrival.getTime() + slot),
        },
        tables: { some: { tableId: { in: tableIds } } },
      },
      select: { id: true },
    });
    if (clash) {
      throw new ConflictException(
        `Tables are already reserved around that time (reservation ${clash.id})`,
      );
    }
  }
}

@WritePermission('reservation.manage')
@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservations: ReservationsService) {}

  @Get()
  async findAll(
    @Query({ schema: reservationListQuerySchema }) query: ReservationListQuery,
  ): Promise<ApiResponse<ReservationDto[]>> {
    const { items, meta } = await this.reservations.findAll(query);
    return ok(items, meta);
  }

  @Get(':id')
  async findOne(
    @Param('id', { schema: idParamSchema }) id: number,
  ): Promise<ApiResponse<ReservationDto>> {
    return ok(await this.reservations.findOne(id));
  }

  @Post()
  async create(
    @Body({ schema: createReservationSchema }) body: CreateReservationInput,
  ): Promise<ApiResponse<ReservationDto>> {
    return ok(await this.reservations.create(body));
  }

  @Patch(':id')
  async update(
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: updateReservationSchema }) body: UpdateReservationInput,
  ): Promise<ApiResponse<ReservationDto>> {
    return ok(await this.reservations.update(id, body));
  }

  @Patch(':id/status')
  async changeStatus(
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: changeReservationStatusSchema })
    body: ChangeReservationStatusInput,
  ): Promise<ApiResponse<ReservationDto>> {
    return ok(await this.reservations.changeStatus(id, body));
  }
}
