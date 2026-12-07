import { Controller, Injectable } from '@nestjs/common';
import type { EmployeeDto, EmployeeStatus } from '@restaurant-hub/shared';
import { createCrudController } from '../../common/crud/crud.controller.js';
import { containsAny, type CrudDelegate, CrudService } from '../../common/crud/crud.service.js';
import { hashPassword } from '../../common/password.js';
import { toDateOnly } from '../../common/serialize.js';
import { toNumber } from '../../common/money.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  type CreateEmployeeInput,
  createEmployeeSchema,
  type EmployeeListQuery,
  employeeListQuerySchema,
  type UpdateEmployeeInput,
  updateEmployeeSchema,
} from './identity.schemas.js';
import { WritePermission } from '../auth/auth.decorators.js';

/** Không bao giờ select passwordHash ra ngoài. */
const EMPLOYEE_SHAPE = {
  select: {
    id: true,
    code: true,
    fullName: true,
    phone: true,
    email: true,
    hireDate: true,
    hourlyRate: true,
    status: true,
    branchId: true,
    roleId: true,
    branch: { select: { name: true } },
    role: { select: { name: true } },
  },
} as const;
type EmployeeRow = Prisma.EmployeeGetPayload<typeof EMPLOYEE_SHAPE>;

@Injectable()
export class EmployeesService extends CrudService<
  EmployeeRow,
  EmployeeDto,
  CreateEmployeeInput,
  UpdateEmployeeInput,
  EmployeeListQuery
> {
  protected readonly resourceName = 'Employee';

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  protected delegate(): CrudDelegate<EmployeeRow> {
    return this.prisma.employee as unknown as CrudDelegate<EmployeeRow>;
  }

  protected override shape(): object {
    return EMPLOYEE_SHAPE;
  }

  protected override buildWhere(query: EmployeeListQuery): object {
    return {
      ...containsAny(query.q, ['fullName', 'code', 'phone', 'email']),
      ...(query.branchId && { branchId: query.branchId }),
      ...(query.roleId && { roleId: query.roleId }),
    };
  }

  override async create(input: CreateEmployeeInput): Promise<EmployeeDto> {
    const { password, hireDate, ...rest } = input;
    const row = await this.prisma.employee.create({
      data: { ...rest, hireDate: new Date(hireDate), passwordHash: await hashPassword(password) },
      ...EMPLOYEE_SHAPE,
    });
    return this.toDto(row);
  }

  override async update(id: number, input: UpdateEmployeeInput): Promise<EmployeeDto> {
    const { password, hireDate, ...rest } = input;
    const row = await this.prisma.employee.update({
      where: { id },
      data: {
        ...rest,
        ...(hireDate && { hireDate: new Date(hireDate) }),
        // Quản lý đặt lại mật khẩu: thu hồi mọi phiên đang mở của nhân viên đó.
        ...(password && { passwordHash: await hashPassword(password), sessionVersion: { increment: 1 } }),
      },
      ...EMPLOYEE_SHAPE,
    });
    return this.toDto(row);
  }

  protected override toDto(row: EmployeeRow): EmployeeDto {
    return {
      id: row.id,
      code: row.code,
      fullName: row.fullName,
      phone: row.phone,
      email: row.email,
      hireDate: toDateOnly(row.hireDate) ?? '',
      hourlyRate: toNumber(row.hourlyRate),
      status: row.status as EmployeeStatus,
      branchId: row.branchId,
      branchName: row.branch.name,
      roleId: row.roleId,
      roleName: row.role.name,
    };
  }
}

@WritePermission('employee.manage')
@Controller('employees')
export class EmployeesController extends createCrudController<
  EmployeeDto,
  CreateEmployeeInput,
  UpdateEmployeeInput,
  EmployeeListQuery
>({
  createSchema: createEmployeeSchema,
  updateSchema: updateEmployeeSchema,
  listQuerySchema: employeeListQuerySchema,
}) {
  constructor(readonly service: EmployeesService) {
    super();
  }
}
