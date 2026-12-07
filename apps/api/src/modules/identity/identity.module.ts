import { Module } from '@nestjs/common';
import { AttendanceController, AttendanceService } from './attendance.js';
import { BranchesController, BranchesService } from './branches.js';
import { EmployeesController, EmployeesService } from './employees.js';
import {
  PermissionsController,
  PermissionsService,
  RolesController,
  RolesService,
} from './roles.js';
import { ShiftsController, ShiftsService } from './shifts.js';

/** D1 - Identity & Staff: chi nhánh, vai trò/quyền, nhân viên, ca làm, chấm công. */
@Module({
  controllers: [
    BranchesController,
    PermissionsController,
    RolesController,
    EmployeesController,
    ShiftsController,
    AttendanceController,
  ],
  providers: [
    BranchesService,
    PermissionsService,
    RolesService,
    EmployeesService,
    ShiftsService,
    AttendanceService,
  ],
})
export class IdentityModule {}
