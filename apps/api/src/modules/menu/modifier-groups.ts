import { Controller, Injectable } from '@nestjs/common';
import type { ModifierGroupDto } from '@restaurant-hub/shared';
import { createCrudController } from '../../common/crud/crud.controller.js';
import { containsAny, type CrudDelegate, CrudService } from '../../common/crud/crud.service.js';
import type { ListQuery } from '../../common/pagination.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  MODIFIER_GROUP_SHAPE,
  type ModifierGroupRow,
  toModifierGroupDto,
} from './menu-item.mapper.js';
import {
  type CreateModifierGroupInput,
  createModifierGroupSchema,
  type UpdateModifierGroupInput,
  updateModifierGroupSchema,
} from './menu.schemas.js';
import { WritePermission } from '../auth/auth.decorators.js';

@Injectable()
export class ModifierGroupsService extends CrudService<
  ModifierGroupRow,
  ModifierGroupDto,
  CreateModifierGroupInput,
  UpdateModifierGroupInput
> {
  protected readonly resourceName = 'Modifier group';

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  protected delegate(): CrudDelegate<ModifierGroupRow> {
    return this.prisma.modifierGroup as unknown as CrudDelegate<ModifierGroupRow>;
  }

  protected override shape(): object {
    return MODIFIER_GROUP_SHAPE;
  }

  protected override buildWhere(query: ListQuery): object {
    return containsAny(query.q, ['name']);
  }

  protected override toCreateData({ options, ...rest }: CreateModifierGroupInput): object {
    return { ...rest, options: { create: options.map(({ id: _id, ...option }) => option) } };
  }

  protected override toDto(row: ModifierGroupRow): ModifierGroupDto {
    return toModifierGroupDto(row);
  }

  /** options (nếu gửi) là danh sách đầy đủ: có id thì cập nhật, không id thì tạo, thiếu thì xóa. */
  override async update(id: number, input: UpdateModifierGroupInput): Promise<ModifierGroupDto> {
    await this.findOne(id);
    const { options, ...rest } = input;

    await this.prisma.$transaction(async (tx) => {
      await tx.modifierGroup.update({ where: { id }, data: rest });
      if (!options) return;

      const keepIds = options.flatMap((o) => (o.id ? [o.id] : []));
      await tx.modifierOption.deleteMany({ where: { groupId: id, id: { notIn: keepIds } } });
      for (const { id: optionId, ...option } of options) {
        if (optionId) {
          await tx.modifierOption.update({ where: { id: optionId, groupId: id }, data: option });
        } else {
          await tx.modifierOption.create({ data: { ...option, groupId: id } });
        }
      }
    });
    return this.findOne(id);
  }
}

@WritePermission('menu.manage')
@Controller('menu/modifier-groups')
export class ModifierGroupsController extends createCrudController<
  ModifierGroupDto,
  CreateModifierGroupInput,
  UpdateModifierGroupInput
>({ createSchema: createModifierGroupSchema, updateSchema: updateModifierGroupSchema }) {
  constructor(readonly service: ModifierGroupsService) {
    super();
  }
}
