import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import type { ApiResponse, CategoryDto } from '@restaurant-hub/shared';
import { ok } from '../../../common/api-response.js';
import {
  idParamSchema,
  type PaginationQuery,
  paginationQuerySchema,
} from '../../../common/pagination.js';
import { CategoriesService } from './categories.service.js';
import {
  type CreateCategoryInput,
  createCategorySchema,
  type UpdateCategoryInput,
  updateCategorySchema,
} from './category.schema.js';
import { WritePermission } from '../../auth/auth.decorators.js';

@WritePermission('menu.manage')
@Controller('menu/categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  async findAll(
    @Query({ schema: paginationQuerySchema }) query: PaginationQuery,
  ): Promise<ApiResponse<CategoryDto[]>> {
    const { items, meta } = await this.categories.findAll(query);
    return ok(items, meta);
  }

  @Get(':id')
  async findOne(@Param('id', { schema: idParamSchema }) id: number): Promise<ApiResponse<CategoryDto>> {
    return ok(await this.categories.findOne(id));
  }

  @Post()
  async create(
    @Body({ schema: createCategorySchema }) body: CreateCategoryInput,
  ): Promise<ApiResponse<CategoryDto>> {
    return ok(await this.categories.create(body));
  }

  @Patch(':id')
  async update(
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: updateCategorySchema }) body: UpdateCategoryInput,
  ): Promise<ApiResponse<CategoryDto>> {
    return ok(await this.categories.update(id, body));
  }
}
