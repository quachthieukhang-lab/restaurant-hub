import { Controller, Get, Injectable, Module } from '@nestjs/common';
import type { ApiResponse, PublicHomeDto } from '@restaurant-hub/shared';
import { ok } from '../../common/api-response.js';
import { toNumber } from '../../common/money.js';
import { dateToTime } from '../../common/time.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { Public } from '../auth/auth.decorators.js';
import { LoginRateLimiter } from '../auth/login-rate-limiter.js';
import { PublicReservationsController, PublicReservationsService } from './public-reservations.js';

const FEATURED_DISH_LIMIT = 6;
const SIGNATURE_LIMIT = 6;
const CANDIDATE_LIMIT = 60;

type Dish = PublicHomeDto['dishes'][number];

const DISH_SELECT = {
  id: true,
  name: true,
  description: true,
  basePrice: true,
  imageUrl: true,
  category: { select: { name: true } },
} as const;

function toDish(d: {
  id: number;
  name: string;
  description: string | null;
  basePrice: Parameters<typeof toNumber>[0];
  imageUrl: string | null;
  category: { name: string };
}): Dish {
  return {
    id: d.id,
    name: d.name,
    description: d.description,
    price: toNumber(d.basePrice),
    imageUrl: d.imageUrl,
    categoryName: d.category.name,
  };
}

/** Lấy xen kẽ giữa các danh mục để món nổi bật đủ khai vị, món chính, đồ uống... */
export function pickAcrossCategories(dishes: Dish[], limit: number): Dish[] {
  const byCategory = dishes.reduce<Record<string, Dish[]>>(
    (acc, d) => ({
      ...acc,
      [d.categoryName]: [...(acc[d.categoryName] ?? []), d],
    }),
    {},
  );
  const queues = Object.values(byCategory);
  const longest = Math.max(0, ...queues.map((q) => q.length));
  const interleaved = Array.from({ length: longest }, (_, round) =>
    queues.flatMap((q) => (round < q.length ? [q[round]] : [])),
  ).flat();
  return interleaved.slice(0, limit);
}

/** Chỉ đọc các trường an toàn để hiển thị cho khách (không giá vốn, không tồn kho). */
@Injectable()
export class PublicHomeService {
  constructor(private readonly prisma: PrismaService) {}

  async home(): Promise<PublicHomeDto> {
    const [branches, dishes, signatureRows] = await Promise.all([
      this.prisma.branch.findMany({
        where: { isActive: true },
        orderBy: { id: 'asc' },
        select: {
          id: true,
          name: true,
          address: true,
          phone: true,
          openTime: true,
          closeTime: true,
        },
      }),
      this.prisma.menuItem.findMany({
        where: { isActive: true, isCombo: false, category: { isActive: true } },
        orderBy: [{ category: { sortOrder: 'asc' } }, { id: 'asc' }],
        take: CANDIDATE_LIMIT,
        select: DISH_SELECT,
      }),
      this.prisma.menuItem.findMany({
        where: { isActive: true, isCombo: false, category: { isActive: true } },
        orderBy: [{ basePrice: 'desc' }, { id: 'asc' }],
        take: SIGNATURE_LIMIT,
        select: DISH_SELECT,
      }),
    ]);

    const signatureIds = new Set(signatureRows.map((d) => d.id));
    return {
      branches: branches.map((b) => ({
        id: b.id,
        name: b.name,
        address: b.address,
        phone: b.phone,
        openTime: dateToTime(b.openTime),
        closeTime: dateToTime(b.closeTime),
      })),
      dishes: pickAcrossCategories(
        dishes.filter((d) => !signatureIds.has(d.id)).map(toDish),
        FEATURED_DISH_LIMIT,
      ),
      signatures: signatureRows.map(toDish),
    };
  }
}

@Public()
@Controller('public')
export class PublicHomeController {
  constructor(private readonly service: PublicHomeService) {}

  @Get('home')
  async home(): Promise<ApiResponse<PublicHomeDto>> {
    return ok(await this.service.home());
  }
}

/** Dữ liệu công khai cho landing page. */
@Module({
  controllers: [PublicHomeController, PublicReservationsController],
  // Bộ đếm riêng cho form đặt bàn công khai (không chung với đăng nhập).
  providers: [PublicHomeService, PublicReservationsService, LoginRateLimiter],
})
export class PublicModule {}
