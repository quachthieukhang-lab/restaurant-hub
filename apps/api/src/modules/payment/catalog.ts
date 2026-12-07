import { Controller, Injectable } from '@nestjs/common';
import type { PaymentMethodDto, PromotionDto } from '@restaurant-hub/shared';
import { createCrudController } from '../../common/crud/crud.controller.js';
import { containsAny, type CrudDelegate, CrudService } from '../../common/crud/crud.service.js';
import type { ListQuery } from '../../common/pagination.js';
import type { PaymentMethod, Promotion } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  type CreatePaymentMethodInput,
  createPaymentMethodSchema,
  type CreatePromotionInput,
  createPromotionSchema,
  type UpdatePaymentMethodInput,
  updatePaymentMethodSchema,
  type UpdatePromotionInput,
  updatePromotionSchema,
} from './payment.schemas.js';
import { WritePermission } from '../auth/auth.decorators.js';

type PromotionRow = Promotion & { items: { itemId: number }[] };

function toPromotionData<T extends { startAt?: string; endAt?: string; itemIds?: number[] }>(
  input: T,
  mode: 'create' | 'update',
): object {
  const { itemIds, ...rest } = input;
  const items =
    itemIds === undefined
      ? undefined
      : {
          ...(mode === 'update' && { deleteMany: {} }),
          create: [...new Set(itemIds)].map((itemId) => ({ itemId })),
        };
  return {
    ...rest,
    ...(items && { items }),
    ...(input.startAt && { startAt: new Date(input.startAt) }),
    ...(input.endAt && { endAt: new Date(input.endAt) }),
  };
}

@Injectable()
export class PaymentMethodsService extends CrudService<
  PaymentMethod,
  PaymentMethodDto,
  CreatePaymentMethodInput,
  UpdatePaymentMethodInput
> {
  protected readonly resourceName = 'Payment method';

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  protected delegate(): CrudDelegate<PaymentMethod> {
    return this.prisma.paymentMethod as unknown as CrudDelegate<PaymentMethod>;
  }

  protected override buildWhere(query: ListQuery): object {
    return containsAny(query.q, ['code', 'name']);
  }
}

@Injectable()
export class PromotionsService extends CrudService<
  PromotionRow,
  PromotionDto,
  CreatePromotionInput,
  UpdatePromotionInput
> {
  protected readonly resourceName = 'Promotion';

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  protected delegate(): CrudDelegate<PromotionRow> {
    return this.prisma.promotion as unknown as CrudDelegate<PromotionRow>;
  }

  protected override shape(): object {
    return { include: { items: { select: { itemId: true } } } };
  }

  protected override toDto(row: PromotionRow): PromotionDto {
    const { items, ...promotion } = row;
    return { ...super.toDto(promotion as PromotionRow), itemIds: items.map((i) => i.itemId) };
  }

  protected override buildWhere(query: ListQuery): object {
    return containsAny(query.q, ['code', 'name']);
  }

  protected override orderBy(): object {
    return { startAt: 'desc' };
  }

  protected override toCreateData(input: CreatePromotionInput): object {
    return toPromotionData(input, 'create');
  }

  protected override toUpdateData(input: UpdatePromotionInput): object {
    return toPromotionData(input, 'update');
  }
}

@WritePermission('branch.manage')
@Controller('payment-methods')
export class PaymentMethodsController extends createCrudController<
  PaymentMethodDto,
  CreatePaymentMethodInput,
  UpdatePaymentMethodInput
>({ createSchema: createPaymentMethodSchema, updateSchema: updatePaymentMethodSchema }) {
  constructor(readonly service: PaymentMethodsService) {
    super();
  }
}

@WritePermission('promotion.manage')
@Controller('promotions')
export class PromotionsController extends createCrudController<
  PromotionDto,
  CreatePromotionInput,
  UpdatePromotionInput
>({ createSchema: createPromotionSchema, updateSchema: updatePromotionSchema }) {
  constructor(readonly service: PromotionsService) {
    super();
  }
}
