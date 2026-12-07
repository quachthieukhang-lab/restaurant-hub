import { randomUUID } from 'node:crypto';
import { Body, Controller, Injectable, Param, Patch } from '@nestjs/common';
import type {
  ApiResponse,
  AreaDto,
  TableDto,
  TableStatus,
} from '@restaurant-hub/shared';
import { ok } from '../../common/api-response.js';
import { createCrudController } from '../../common/crud/crud.controller.js';
import { idParamSchema } from '../../common/pagination.js';
import {
  containsAny,
  type CrudDelegate,
  CrudService,
} from '../../common/crud/crud.service.js';
import type { Area, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  type BranchScopedQuery,
  branchScopedQuerySchema,
  type CreateAreaInput,
  createAreaSchema,
  type CreateTableInput,
  createTableSchema,
  type TableListQuery,
  tableListQuerySchema,
  type TableStatusInput,
  tableStatusSchema,
  type UpdateAreaInput,
  updateAreaSchema,
  type UpdateTableInput,
  updateTableSchema,
} from './reservation.schemas.js';
import { RequirePermission, WritePermission } from '../auth/auth.decorators.js';

/** Order còn đang phục vụ trên bàn. */
export const ACTIVE_ORDER_STATUSES = ['OPEN', 'IN_PROGRESS', 'SERVED'];

@Injectable()
export class AreasService extends CrudService<
  Area,
  AreaDto,
  CreateAreaInput,
  UpdateAreaInput,
  BranchScopedQuery
> {
  protected readonly resourceName = 'Area';

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  protected delegate(): CrudDelegate<Area> {
    return this.prisma.area as unknown as CrudDelegate<Area>;
  }

  protected override buildWhere(query: BranchScopedQuery): object {
    return {
      ...containsAny(query.q, ['name']),
      ...(query.branchId && { branchId: query.branchId }),
    };
  }

  protected override orderBy(): object[] {
    return [{ floor: 'asc' }, { name: 'asc' }];
  }
}

const TABLE_SHAPE = {
  include: {
    area: { select: { name: true, branchId: true } },
    orders: {
      where: { status: { in: ACTIVE_ORDER_STATUSES } },
      select: { id: true },
      orderBy: { createdAt: 'desc' },
      take: 1,
    },
  },
} as const;
type TableRow = Prisma.RestaurantTableGetPayload<typeof TABLE_SHAPE>;

@Injectable()
export class TablesService extends CrudService<
  TableRow,
  TableDto,
  CreateTableInput,
  UpdateTableInput,
  TableListQuery
> {
  protected readonly resourceName = 'Table';

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  protected delegate(): CrudDelegate<TableRow> {
    return this.prisma.restaurantTable as unknown as CrudDelegate<TableRow>;
  }

  protected override shape(): object {
    return TABLE_SHAPE;
  }

  protected override buildWhere(query: TableListQuery): object {
    return {
      ...containsAny(query.q, ['tableNumber']),
      ...(query.areaId && { areaId: query.areaId }),
      ...(query.branchId && { area: { branchId: query.branchId } }),
      ...(query.status && { status: query.status }),
    };
  }

  protected override orderBy(): object[] {
    return [{ areaId: 'asc' }, { tableNumber: 'asc' }];
  }

  protected override toCreateData(input: CreateTableInput): object {
    return { ...input, qrCode: input.qrCode ?? `table-${randomUUID()}` };
  }

  protected override toDto(row: TableRow): TableDto {
    return {
      id: row.id,
      areaId: row.areaId,
      areaName: row.area.name,
      branchId: row.area.branchId,
      tableNumber: row.tableNumber,
      capacity: row.capacity,
      qrCode: row.qrCode,
      status: row.status as TableStatus,
      openOrderId: row.orders[0]?.id ?? null,
    };
  }
}

@WritePermission('branch.manage')
@Controller('areas')
export class AreasController extends createCrudController<
  AreaDto,
  CreateAreaInput,
  UpdateAreaInput,
  BranchScopedQuery
>({
  createSchema: createAreaSchema,
  updateSchema: updateAreaSchema,
  listQuerySchema: branchScopedQuerySchema,
}) {
  constructor(readonly service: AreasService) {
    super();
  }
}

@WritePermission('branch.manage')
@Controller('tables')
export class TablesController extends createCrudController<
  TableDto,
  CreateTableInput,
  UpdateTableInput,
  TableListQuery
>({
  createSchema: createTableSchema,
  updateSchema: updateTableSchema,
  listQuerySchema: tableListQuerySchema,
}) {
  constructor(readonly service: TablesService) {
    super();
  }

  /** Đổi trạng thái bàn (dọn bàn, giữ bàn...) cho nhân viên phục vụ. */
  @Patch(':id/status')
  @RequirePermission('order.create')
  async setStatus(
    @Param('id', { schema: idParamSchema }) id: number,
    @Body({ schema: tableStatusSchema }) body: TableStatusInput,
  ): Promise<ApiResponse<TableDto>> {
    return ok(await this.service.update(id, { status: body.status }));
  }
}
