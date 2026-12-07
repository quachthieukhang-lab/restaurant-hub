import { Controller, Injectable } from '@nestjs/common';
import type { BranchDto } from '@restaurant-hub/shared';
import { createCrudController } from '../../common/crud/crud.controller.js';
import { containsAny, type CrudDelegate, CrudService } from '../../common/crud/crud.service.js';
import type { ListQuery } from '../../common/pagination.js';
import { dateToTime, timeToDate } from '../../common/time.js';
import type { Branch } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  type CreateBranchInput,
  createBranchSchema,
  type UpdateBranchInput,
  updateBranchSchema,
} from './identity.schemas.js';
import { WritePermission } from '../auth/auth.decorators.js';

function toTimeData<T extends { openTime?: string; closeTime?: string }>(input: T): object {
  return {
    ...input,
    ...(input.openTime && { openTime: timeToDate(input.openTime) }),
    ...(input.closeTime && { closeTime: timeToDate(input.closeTime) }),
  };
}

@Injectable()
export class BranchesService extends CrudService<Branch, BranchDto, CreateBranchInput, UpdateBranchInput> {
  protected readonly resourceName = 'Branch';

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  protected delegate(): CrudDelegate<Branch> {
    return this.prisma.branch as unknown as CrudDelegate<Branch>;
  }

  protected override buildWhere(query: ListQuery): object {
    return containsAny(query.q, ['name', 'address']);
  }

  protected override toCreateData(input: CreateBranchInput): object {
    return toTimeData(input);
  }

  protected override toUpdateData(input: UpdateBranchInput): object {
    return toTimeData(input);
  }

  protected override toDto(row: Branch): BranchDto {
    return {
      id: row.id,
      name: row.name,
      address: row.address,
      phone: row.phone,
      openTime: dateToTime(row.openTime),
      closeTime: dateToTime(row.closeTime),
      isActive: row.isActive,
    };
  }
}

@WritePermission('branch.manage')
@Controller('branches')
export class BranchesController extends createCrudController<
  BranchDto,
  CreateBranchInput,
  UpdateBranchInput
>({ createSchema: createBranchSchema, updateSchema: updateBranchSchema }) {
  constructor(readonly service: BranchesService) {
    super();
  }
}
