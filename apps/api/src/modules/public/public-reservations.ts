import {
  BadRequestException,
  Body,
  Controller,
  HttpException,
  HttpStatus,
  Injectable,
  Post,
  Req,
} from '@nestjs/common';
import type { ApiResponse, PublicReservationDto } from '@restaurant-hub/shared';
import type { Request } from 'express';
import { z } from 'zod';
import { ok } from '../../common/api-response.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { Public } from '../auth/auth.decorators.js';
import { LoginRateLimiter } from '../auth/login-rate-limiter.js';

const MINUTE_MS = 60_000;
/** Đặt trước ít nhất 30 phút, tối đa 60 ngày. */
const MIN_LEAD_MS = 30 * MINUTE_MS;
const MAX_AHEAD_MS = 60 * 24 * 60 * MINUTE_MS;
/** Mỗi IP gửi tối đa 5 yêu cầu đặt bàn / 15 phút. */
const MAX_REQUESTS_PER_IP = 5;
const MAX_PUBLIC_PARTY = 30;

export const publicReservationSchema = z.object({
  branchId: z.number().int().positive(),
  fullName: z.string().trim().min(2).max(120),
  phone: z
    .string()
    .trim()
    .regex(/^(\+84|0)[0-9]{9,10}$/, 'Số điện thoại không hợp lệ'),
  arrivalTime: z.iso.datetime({ offset: true }),
  guestCount: z.number().int().min(1).max(MAX_PUBLIC_PARTY),
  specialRequest: z.string().trim().max(500).nullable().optional(),
});
export type PublicReservationInput = z.infer<typeof publicReservationSchema>;

/** Lý do không nhận giờ đến, hoặc null nếu hợp lệ. */
export function arrivalWindowError(arrival: Date, now: Date): string | null {
  const ahead = arrival.getTime() - now.getTime();
  if (ahead < MIN_LEAD_MS) return 'Vui lòng đặt trước ít nhất 30 phút';
  if (ahead > MAX_AHEAD_MS) return 'Chỉ nhận đặt bàn trong vòng 60 ngày tới';
  return null;
}

/**
 * Giờ đến (giờ địa phương của máy chủ) có nằm trong giờ mở cửa không.
 * Cột TIME của Postgres đọc ra dạng Date UTC ngày 1970-01-01. Hỗ trợ quán mở qua nửa đêm.
 */
export function withinOpeningHours(
  arrival: Date,
  open: Date,
  close: Date,
): boolean {
  const at = arrival.getHours() * 60 + arrival.getMinutes();
  const from = open.getUTCHours() * 60 + open.getUTCMinutes();
  const to = close.getUTCHours() * 60 + close.getUTCMinutes();
  return from <= to ? at >= from && at < to : at >= from || at < to;
}

/**
 * Khách tự gửi yêu cầu đặt bàn từ landing. Tạo lượt đặt PENDING chưa gán bàn;
 * lễ tân xác nhận và xếp bàn trong trang quản lý. Không trả dữ liệu khách cũ ra ngoài.
 */
@Injectable()
export class PublicReservationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    input: PublicReservationInput,
    now = new Date(),
  ): Promise<PublicReservationDto> {
    const arrival = new Date(input.arrivalTime);
    const windowError = arrivalWindowError(arrival, now);
    if (windowError) throw new BadRequestException(windowError);

    const branch = await this.prisma.branch.findFirst({
      where: { id: input.branchId, isActive: true },
      select: { name: true, openTime: true, closeTime: true },
    });
    if (!branch) throw new BadRequestException('Chi nhánh không tồn tại');
    if (!withinOpeningHours(arrival, branch.openTime, branch.closeTime)) {
      throw new BadRequestException(
        'Giờ đến nằm ngoài giờ mở cửa của chi nhánh',
      );
    }

    // Khách cũ (theo SĐT) giữ nguyên hồ sơ: form công khai không được sửa tên khách đã có.
    const customer = await this.prisma.customer.upsert({
      where: { phone: input.phone },
      update: {},
      create: { fullName: input.fullName, phone: input.phone },
      select: { id: true },
    });
    const reservation = await this.prisma.reservation.create({
      data: {
        branchId: input.branchId,
        customerId: customer.id,
        arrivalTime: arrival,
        guestCount: input.guestCount,
        specialRequest: [`Đặt online: ${input.fullName}`, input.specialRequest]
          .filter(Boolean)
          .join(' · '),
        status: 'PENDING',
      },
      select: { id: true, arrivalTime: true, guestCount: true },
    });
    return {
      id: reservation.id,
      branchName: branch.name,
      arrivalTime: reservation.arrivalTime.toISOString(),
      guestCount: reservation.guestCount,
      status: 'PENDING',
    };
  }
}

@Public()
@Controller('public/reservations')
export class PublicReservationsController {
  constructor(
    private readonly reservations: PublicReservationsService,
    private readonly limiter: LoginRateLimiter,
  ) {}

  @Post()
  async create(
    @Body({ schema: publicReservationSchema }) body: PublicReservationInput,
    @Req() request: Request,
  ): Promise<ApiResponse<PublicReservationDto>> {
    if (
      !this.limiter.hit(
        `public-reservation:${request.ip ?? 'unknown'}`,
        MAX_REQUESTS_PER_IP,
      )
    ) {
      throw new HttpException(
        'Bạn đã gửi nhiều yêu cầu, vui lòng gọi điện cho nhà hàng',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return ok(await this.reservations.create(body));
  }
}
