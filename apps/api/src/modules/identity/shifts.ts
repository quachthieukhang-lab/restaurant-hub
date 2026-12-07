import { Controller, Injectable } from '@nestjs/common';
import type { ShiftDto } from '@restaurant-hub/shared';
import { createCrudController } from '../../common/crud/crud.controller.js';
import { containsAny, type CrudDelegate, CrudService } from '../../common/crud/crud.service.js';
import { dateToTime, timeToDate } from '../../common/time.js';
import type { Shift } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  type BranchScopedQuery,
  branchScopedQuerySchema,
  type CreateShiftInput,
  createShiftSchema,
  type UpdateShiftInput,
  updateShiftSchema,
} from './identity.schemas.js';
import { WritePermission } from '../auth/auth.decorators.js';

function toShiftData<T extends { startTime?: string; endTime?: string }>(input: T): object {
  return {
    ...input,
    ...(input.startTime && { startTime: timeToDate(input.startTime) }),
    ...(input.endTime && { endTime: timeToDate(input.endTime) }),
  };
}

@Injectable()
export class ShiftsService extends CrudService<
  Shift,
  ShiftDto,
  CreateShiftInput,
  UpdateShiftInput,
  BranchScopedQuery
> {
  protected readonly resourceName = 'Shift';

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  protected delegate(): CrudDelegate<Shift> {
    return this.prisma.shift as unknown as CrudDelegate<Shift>;
  }

  protected override buildWhere(query: BranchScopedQuery): object {
    return {
      ...containsAny(query.q, ['name']),
      ...(query.branchId && { branchId: query.branchId }),
    };
  }

  protected override orderBy(): object[] {
    return [{ branchId: 'asc' }, { startTime: 'asc' }];
  }

  protected override toCreateData(input: CreateShiftInput): object {
    return toShiftData(input);
  }

  protected override toUpdateData(input: UpdateShiftInput): object {
    return toShiftData(input);
  }

  protected override toDto(row: Shift): ShiftDto {
    return {
      id: row.id,
      branchId: row.branchId,
      name: row.name,
      startTime: dateToTime(row.startTime),
      endTime: dateToTime(row.endTime),
    };
  }
}

@WritePermission('employee.manage')
@Controller('shifts')
export class ShiftsController extends createCrudController<
  ShiftDto,
  CreateShiftInput,
  UpdateShiftInput,
  BranchScopedQuery
>({
  createSchema: createShiftSchema,
  updateSchema: updateShiftSchema,
  listQuerySchema: branchScopedQuerySchema,
}) {
  constructor(readonly service: ShiftsService) {
    super();
  }
}
