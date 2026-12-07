import { Controller, Injectable } from '@nestjs/common';
import type { CustomerDto } from '@restaurant-hub/shared';
import { createCrudController } from '../../common/crud/crud.controller.js';
import { containsAny, type CrudDelegate, CrudService } from '../../common/crud/crud.service.js';
import type { ListQuery } from '../../common/pagination.js';
import { toDateOnly } from '../../common/serialize.js';
import type { Customer } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  type CreateCustomerInput,
  createCustomerSchema,
  type UpdateCustomerInput,
  updateCustomerSchema,
} from './reservation.schemas.js';
import { WritePermission } from '../auth/auth.decorators.js';

function toCustomerData<T extends { birthday?: string | null }>(input: T): object {
  if (input.birthday === undefined) return input;
  return { ...input, birthday: input.birthday ? new Date(input.birthday) : null };
}

@Injectable()
export class CustomersService extends CrudService<
  Customer,
  CustomerDto,
  CreateCustomerInput,
  UpdateCustomerInput
> {
  protected readonly resourceName = 'Customer';

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  protected delegate(): CrudDelegate<Customer> {
    return this.prisma.customer as unknown as CrudDelegate<Customer>;
  }

  protected override buildWhere(query: ListQuery): object {
    return containsAny(query.q, ['fullName', 'phone', 'email']);
  }

  protected override orderBy(): object {
    return { createdAt: 'desc' };
  }

  protected override toCreateData(input: CreateCustomerInput): object {
    return toCustomerData(input);
  }

  protected override toUpdateData(input: UpdateCustomerInput): object {
    return toCustomerData(input);
  }

  protected override toDto(row: Customer): CustomerDto {
    return {
      id: row.id,
      fullName: row.fullName,
      phone: row.phone,
      email: row.email,
      birthday: toDateOnly(row.birthday),
      loyaltyPoints: row.loyaltyPoints,
      membershipTier: row.membershipTier,
      createdAt: row.createdAt.toISOString(),
    };
  }
}

@WritePermission('reservation.manage')
@Controller('customers')
export class CustomersController extends createCrudController<
  CustomerDto,
  CreateCustomerInput,
  UpdateCustomerInput
>({ createSchema: createCustomerSchema, updateSchema: updateCustomerSchema }) {
  constructor(readonly service: CustomersService) {
    super();
  }
}
