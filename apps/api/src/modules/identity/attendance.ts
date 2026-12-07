import {
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Injectable,
  NotFoundException,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import type { ApiResponse, AttendanceDto, AttendanceStatus } from '@restaurant-hub/shared';
import { ok } from '../../common/api-response.js';
import { idParamSchema, toSkipTake } from '../../common/pagination.js';
import { toDateOnly } from '../../common/serialize.js';
import { dateToTime } from '../../common/time.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { resolveAttendanceStatus, toWorkDate } from './attendance.rules.js';
import {
  type AttendanceListQuery,
  attendanceListQuerySchema,
  type CheckInInput,
  checkInSchema,
} from './identity.schemas.js';
import { AllowBodyEmployeeId, WritePermission } from '../auth/auth.decorators.js';

const ATTENDANCE_SHAPE = {
  include: {
    employee: { select: { fullName: true } },
    shift: { select: { name: true } },
  },
} as const;
type AttendanceRow = Prisma.AttendanceGetPayload<typeof ATTENDANCE_SHAPE>;

function toAttendanceDto(row: AttendanceRow): AttendanceDto {
  return {
    id: row.id,
    employeeId: row.employeeId,
    employeeName: row.employee.fullName,
    shiftId: row.shiftId,
    shiftName: row.shift.name,
    workDate: toDateOnly(row.workDate) ?? '',
    checkIn: row.checkIn?.toISOString() ?? null,
    checkOut: row.checkOut?.toISOString() ?? null,
    status: row.status as AttendanceStatus,
    note: row.note,
  };
}

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: AttendanceListQuery) {
    const where: Prisma.AttendanceWhereInput = {
      ...(query.employeeId && { employeeId: query.employeeId }),
      ...(query.branchId && { employee: { branchId: query.branchId } }),
      ...(query.date && { workDate: new Date(query.date) }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.attendance.findMany({
        where,
        orderBy: [{ workDate: 'desc' }, { checkIn: 'desc' }],
        ...ATTENDANCE_SHAPE,
        ...toSkipTake(query),
      }),
      this.prisma.attendance.count({ where }),
    ]);
    return { items: rows.map(toAttendanceDto), meta: { total, page: query.page, limit: query.limit } };
  }

  async checkIn(input: CheckInInput, now = new Date()): Promise<AttendanceDto> {
    const shift = await this.prisma.shift.findUnique({ where: { id: input.shiftId } });
    if (!shift) throw new NotFoundException(`Shift ${input.shiftId} not found`);

    const workDate = toWorkDate(now);
    const existing = await this.prisma.attendance.findFirst({
      where: { employeeId: input.employeeId, shiftId: input.shiftId, workDate },
    });
    if (existing) throw new ConflictException('Employee already checked in for this shift today');

    const row = await this.prisma.attendance.create({
      data: {
        employeeId: input.employeeId,
        shiftId: input.shiftId,
        workDate,
        checkIn: now,
        status: resolveAttendanceStatus(now, dateToTime(shift.startTime)),
        note: input.note,
      },
      ...ATTENDANCE_SHAPE,
    });
    return toAttendanceDto(row);
  }

  async checkOut(id: number, now = new Date()): Promise<AttendanceDto> {
    const attendance = await this.prisma.attendance.findUnique({ where: { id } });
    if (!attendance) throw new NotFoundException(`Attendance ${id} not found`);
    if (attendance.checkOut) throw new ConflictException('Already checked out');

    const row = await this.prisma.attendance.update({
      where: { id },
      data: { checkOut: now },
      ...ATTENDANCE_SHAPE,
    });
    return toAttendanceDto(row);
  }
}

@WritePermission('employee.manage')
@AllowBodyEmployeeId()
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Get()
  async findAll(
    @Query({ schema: attendanceListQuerySchema }) query: AttendanceListQuery,
  ): Promise<ApiResponse<AttendanceDto[]>> {
    const { items, meta } = await this.attendance.findAll(query);
    return ok(items, meta);
  }

  @Post('check-in')
  async checkIn(@Body({ schema: checkInSchema }) body: CheckInInput): Promise<ApiResponse<AttendanceDto>> {
    return ok(await this.attendance.checkIn(body));
  }

  @Post(':id/check-out')
  @HttpCode(HttpStatus.OK)
  async checkOut(@Param('id', { schema: idParamSchema }) id: number): Promise<ApiResponse<AttendanceDto>> {
    return ok(await this.attendance.checkOut(id));
  }
}
