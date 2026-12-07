import { Module } from '@nestjs/common';
import { CategoriesController } from './categories/categories.controller.js';
import { CategoriesService } from './categories/categories.service.js';
import { MenuItemsController, MenuItemsService, PosMenuController } from './menu-items.js';
import { ModifierGroupsController, ModifierGroupsService } from './modifier-groups.js';

/** D3 - Menu: danh mục, món, nhóm tùy chọn, giá theo chi nhánh, combo, menu POS. */
@Module({
  controllers: [CategoriesController, MenuItemsController, PosMenuController, ModifierGroupsController],
  providers: [CategoriesService, MenuItemsService, ModifierGroupsService],
  exports: [MenuItemsService],
})
export class MenuModule {}
