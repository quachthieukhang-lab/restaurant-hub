import { Body, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import type { z } from 'zod';
import type { ApiResponse } from '@restaurant-hub/shared';
import { ok } from '../api-response.js';
import { idParamSchema, type ListQuery, listQuerySchema } from '../pagination.js';
import type { CrudService } from './crud.service.js';

interface CrudControllerOptions {
  createSchema: z.ZodType;
  updateSchema: z.ZodType;
  /** Query của list; mặc định là phân trang + `q`. */
  listQuerySchema?: z.ZodType;
}

/**
 * Sinh controller CRUD chuẩn: GET /, GET /:id, POST /, PATCH /:id, DELETE /:id.
 * Dùng: `@Controller('branches') class X extends createCrudController<Dto, C, U>({...})`
 * và inject service vào `readonly service` qua constructor.
 */
export function createCrudController<TDto, TCreate, TUpdate, TQuery extends ListQuery = ListQuery>(
  options: CrudControllerOptions,
) {
  const querySchema = options.listQuerySchema ?? listQuerySchema;

  abstract class CrudControllerBase {
    abstract readonly service: CrudService<unknown, TDto, TCreate, TUpdate, TQuery>;

    @Get()
    async findAll(@Query({ schema: querySchema }) query: TQuery): Promise<ApiResponse<TDto[]>> {
      const { items, meta } = await this.service.findAll(query);
      return ok(items, meta);
    }

    @Get(':id')
    async findOne(@Param('id', { schema: idParamSchema }) id: number): Promise<ApiResponse<TDto>> {
      return ok(await this.service.findOne(id));
    }

    @Post()
    async create(@Body({ schema: options.createSchema }) body: TCreate): Promise<ApiResponse<TDto>> {
      return ok(await this.service.create(body));
    }

    @Patch(':id')
    async update(
      @Param('id', { schema: idParamSchema }) id: number,
      @Body({ schema: options.updateSchema }) body: TUpdate,
    ): Promise<ApiResponse<TDto>> {
      return ok(await this.service.update(id, body));
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async remove(@Param('id', { schema: idParamSchema }) id: number): Promise<void> {
      await this.service.remove(id);
    }
  }

  return CrudControllerBase;
}
