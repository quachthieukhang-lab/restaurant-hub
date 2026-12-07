import { z } from 'zod';

export const MAX_PAGE_SIZE = 200;
const DEFAULT_PAGE_SIZE = 20;

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

/** Query mặc định cho list: phân trang + tìm kiếm tự do `q`. */
export const listQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().min(1).max(100).optional(),
});

export type ListQuery = z.infer<typeof listQuerySchema>;

export const idParamSchema = z.coerce.number().int().positive();

/** Tham số `?branchId=` dùng lại ở nhiều resource. */
export const optionalIdQuery = z.coerce.number().int().positive().optional();

export function toSkipTake({ page, limit }: PaginationQuery): { skip: number; take: number } {
  return { skip: (page - 1) * limit, take: limit };
}
