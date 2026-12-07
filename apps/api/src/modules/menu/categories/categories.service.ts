import { Injectable, NotFoundException } from '@nestjs/common';
import type { CategoryDto, PaginationMeta } from '@restaurant-hub/shared';
import { type PaginationQuery, toSkipTake } from '../../../common/pagination.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { CreateCategoryInput, UpdateCategoryInput } from './category.schema.js';

const CATEGORY_SELECT = {
  id: true,
  parentId: true,
  name: true,
  sortOrder: true,
  isActive: true,
} as const;

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: PaginationQuery): Promise<{ items: CategoryDto[]; meta: PaginationMeta }> {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.category.findMany({
        select: CATEGORY_SELECT,
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
        ...toSkipTake(query),
      }),
      this.prisma.category.count(),
    ]);
    return { items, meta: { total, page: query.page, limit: query.limit } };
  }

  async findOne(id: number): Promise<CategoryDto> {
    const category = await this.prisma.category.findUnique({ where: { id }, select: CATEGORY_SELECT });
    if (!category) {
      throw new NotFoundException(`Category ${id} not found`);
    }
    return category;
  }

  create(input: CreateCategoryInput): Promise<CategoryDto> {
    return this.prisma.category.create({ data: input, select: CATEGORY_SELECT });
  }

  update(id: number, input: UpdateCategoryInput): Promise<CategoryDto> {
    return this.prisma.category.update({ where: { id }, data: input, select: CATEGORY_SELECT });
  }
}
