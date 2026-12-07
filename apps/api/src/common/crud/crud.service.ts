import { NotFoundException } from '@nestjs/common';
import type { PaginationMeta } from '@restaurant-hub/shared';
import { type ListQuery, toSkipTake } from '../pagination.js';
import { serialize } from '../serialize.js';

/**
 * Tập con của Prisma model delegate mà CRUD cần. Prisma delegate có signature generic phức tạp,
 * nên mỗi service ép kiểu một lần ở `delegate()` (xem các service con).
 */
export interface CrudDelegate<TRow> {
  findMany(args: object): Promise<TRow[]>;
  count(args: object): Promise<number>;
  findUnique(args: object): Promise<TRow | null>;
  create(args: object): Promise<TRow>;
  update(args: object): Promise<TRow>;
  delete(args: object): Promise<TRow>;
}

export interface ListResult<TDto> {
  items: TDto[];
  meta: PaginationMeta;
}

/**
 * CRUD theo khóa `id` số. Service con override các hook để thêm where/include/orderBy,
 * biến đổi input → data và row → DTO.
 */
export abstract class CrudService<
  TRow,
  TDto,
  TCreate,
  TUpdate,
  TQuery extends ListQuery = ListQuery,
> {
  protected abstract readonly resourceName: string;

  protected abstract delegate(): CrudDelegate<TRow>;

  /** where cho list, dựa trên query (q, branchId...). */
  protected buildWhere(_query: TQuery): object {
    return {};
  }

  protected orderBy(): object | object[] {
    return { id: 'asc' };
  }

  /** `select` hoặc `include` dùng chung cho mọi truy vấn trả về row. */
  protected shape(): object {
    return {};
  }

  protected toCreateData(input: TCreate): object {
    return input as object;
  }

  protected toUpdateData(input: TUpdate): object {
    return input as object;
  }

  protected toDto(row: TRow): TDto {
    return serialize(row) as TDto;
  }

  async findAll(query: TQuery): Promise<ListResult<TDto>> {
    const where = this.buildWhere(query);
    const [rows, total] = await Promise.all([
      this.delegate().findMany({
        where,
        orderBy: this.orderBy(),
        ...this.shape(),
        ...toSkipTake(query),
      }),
      this.delegate().count({ where }),
    ]);
    return {
      items: rows.map((row) => this.toDto(row)),
      meta: { total, page: query.page, limit: query.limit },
    };
  }

  async findOne(id: number): Promise<TDto> {
    const row = await this.delegate().findUnique({
      where: { id },
      ...this.shape(),
    });
    if (!row) {
      throw new NotFoundException(`${this.resourceName} ${id} not found`);
    }
    return this.toDto(row);
  }

  async create(input: TCreate): Promise<TDto> {
    const row = await this.delegate().create({
      data: this.toCreateData(input),
      ...this.shape(),
    });
    return this.toDto(row);
  }

  async update(id: number, input: TUpdate): Promise<TDto> {
    const row = await this.delegate().update({
      where: { id },
      data: this.toUpdateData(input),
      ...this.shape(),
    });
    return this.toDto(row);
  }

  async remove(id: number): Promise<void> {
    await this.delegate().delete({ where: { id } });
  }
}

/** where tìm kiếm không phân biệt hoa thường trên một hoặc nhiều cột text. */
export function containsAny(q: string | undefined, fields: string[]): object {
  if (!q) return {};
  return {
    OR: fields.map((field) => ({
      [field]: { contains: q, mode: 'insensitive' },
    })),
  };
}
