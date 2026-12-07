import { Controller, Get, Injectable } from '@nestjs/common';
import type { ApiResponse, PermissionDto, RoleDto } from '@restaurant-hub/shared';
import { ok } from '../../common/api-response.js';
import { createCrudController } from '../../common/crud/crud.controller.js';
import { containsAny, type CrudDelegate, CrudService } from '../../common/crud/crud.service.js';
import type { ListQuery } from '../../common/pagination.js';
import type { Permission, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  type CreatePermissionInput,
  createPermissionSchema,
  type CreateRoleInput,
  createRoleSchema,
  type UpdatePermissionInput,
  updatePermissionSchema,
  type UpdateRoleInput,
  updateRoleSchema,
} from './identity.schemas.js';
import { WritePermission } from '../auth/auth.decorators.js';

const ROLE_SHAPE = { include: { permissions: { select: { permissionId: true } } } } as const;
type RoleRow = Prisma.RoleGetPayload<typeof ROLE_SHAPE>;

@Injectable()
export class PermissionsService extends CrudService<
  Permission,
  PermissionDto,
  CreatePermissionInput,
  UpdatePermissionInput
> {
  protected readonly resourceName = 'Permission';

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  protected delegate(): CrudDelegate<Permission> {
    return this.prisma.permission as unknown as CrudDelegate<Permission>;
  }

  protected override buildWhere(query: ListQuery): object {
    return containsAny(query.q, ['code', 'module']);
  }

  protected override orderBy(): object[] {
    return [{ module: 'asc' }, { code: 'asc' }];
  }
}

@Injectable()
export class RolesService extends CrudService<RoleRow, RoleDto, CreateRoleInput, UpdateRoleInput> {
  protected readonly resourceName = 'Role';

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  protected delegate(): CrudDelegate<RoleRow> {
    return this.prisma.role as unknown as CrudDelegate<RoleRow>;
  }

  protected override shape(): object {
    return ROLE_SHAPE;
  }

  protected override buildWhere(query: ListQuery): object {
    return containsAny(query.q, ['code', 'name']);
  }

  protected override toCreateData({ permissionIds, ...rest }: CreateRoleInput): object {
    return {
      ...rest,
      permissions: { create: permissionIds.map((permissionId) => ({ permissionId })) },
    };
  }

  /** permissionIds (nếu gửi) thay thế toàn bộ quyền hiện tại của role. */
  protected override toUpdateData({ permissionIds, ...rest }: UpdateRoleInput): object {
    if (!permissionIds) return rest;
    return {
      ...rest,
      permissions: {
        deleteMany: {},
        create: permissionIds.map((permissionId) => ({ permissionId })),
      },
    };
  }

  protected override toDto(row: RoleRow): RoleDto {
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      description: row.description,
      permissionIds: row.permissions.map((p) => p.permissionId),
    };
  }
}

@WritePermission('employee.manage')
@Controller('permissions')
export class PermissionsController extends createCrudController<
  PermissionDto,
  CreatePermissionInput,
  UpdatePermissionInput
>({ createSchema: createPermissionSchema, updateSchema: updatePermissionSchema }) {
  constructor(readonly service: PermissionsService) {
    super();
  }

  /** Toàn bộ quyền, không phân trang (cho màn hình phân quyền). */
  @Get('all')
  async listAll(): Promise<ApiResponse<PermissionDto[]>> {
    const { items } = await this.service.findAll({ page: 1, limit: 200 });
    return ok(items);
  }
}

@WritePermission('employee.manage')
@Controller('roles')
export class RolesController extends createCrudController<RoleDto, CreateRoleInput, UpdateRoleInput>({
  createSchema: createRoleSchema,
  updateSchema: updateRoleSchema,
}) {
  constructor(readonly service: RolesService) {
    super();
  }
}
