import { Controller, Injectable } from '@nestjs/common';
import type { IngredientDto, SupplierDto } from '@restaurant-hub/shared';
import { createCrudController } from '../../common/crud/crud.controller.js';
import { containsAny, type CrudDelegate, CrudService } from '../../common/crud/crud.service.js';
import type { ListQuery } from '../../common/pagination.js';
import type { Ingredient, Supplier } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  type CreateIngredientInput,
  createIngredientSchema,
  type CreateSupplierInput,
  createSupplierSchema,
  type UpdateIngredientInput,
  updateIngredientSchema,
  type UpdateSupplierInput,
  updateSupplierSchema,
} from './inventory.schemas.js';
import { WritePermission } from '../auth/auth.decorators.js';

@Injectable()
export class IngredientsService extends CrudService<
  Ingredient,
  IngredientDto,
  CreateIngredientInput,
  UpdateIngredientInput
> {
  protected readonly resourceName = 'Ingredient';

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  protected delegate(): CrudDelegate<Ingredient> {
    return this.prisma.ingredient as unknown as CrudDelegate<Ingredient>;
  }

  protected override buildWhere(query: ListQuery): object {
    return containsAny(query.q, ['name', 'code']);
  }

  protected override orderBy(): object {
    return { name: 'asc' };
  }
}

@Injectable()
export class SuppliersService extends CrudService<
  Supplier,
  SupplierDto,
  CreateSupplierInput,
  UpdateSupplierInput
> {
  protected readonly resourceName = 'Supplier';

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  protected delegate(): CrudDelegate<Supplier> {
    return this.prisma.supplier as unknown as CrudDelegate<Supplier>;
  }

  protected override buildWhere(query: ListQuery): object {
    return containsAny(query.q, ['name', 'contactName', 'phone', 'taxCode']);
  }

  protected override orderBy(): object {
    return { name: 'asc' };
  }
}

@WritePermission('inventory.manage')
@Controller('inventory/ingredients')
export class IngredientsController extends createCrudController<
  IngredientDto,
  CreateIngredientInput,
  UpdateIngredientInput
>({ createSchema: createIngredientSchema, updateSchema: updateIngredientSchema }) {
  constructor(readonly service: IngredientsService) {
    super();
  }
}

@WritePermission('inventory.manage')
@Controller('inventory/suppliers')
export class SuppliersController extends createCrudController<
  SupplierDto,
  CreateSupplierInput,
  UpdateSupplierInput
>({ createSchema: createSupplierSchema, updateSchema: updateSupplierSchema }) {
  constructor(readonly service: SuppliersService) {
    super();
  }
}
