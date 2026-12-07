import { z } from 'zod';
import { listQuerySchema, optionalIdQuery } from '../../common/pagination.js';
import { TIME_PATTERN } from '../../common/time.js';

const time = z.string().regex(TIME_PATTERN, 'Expected HH:mm');
const phone = z.string().trim().regex(/^[0-9+\s-]{8,15}$/, 'Invalid phone number');
const isoDate = z.iso.date();
const id = z.number().int().positive();

export const createBranchSchema = z.object({
  name: z.string().trim().min(1).max(120),
  address: z.string().trim().min(1).max(255),
  phone: phone.nullable().optional(),
  openTime: time,
  closeTime: time,
  isActive: z.boolean().default(true),
});
export const updateBranchSchema = createBranchSchema.partial();
export type CreateBranchInput = z.infer<typeof createBranchSchema>;
export type UpdateBranchInput = z.infer<typeof updateBranchSchema>;

export const createPermissionSchema = z.object({
  code: z.string().trim().min(1).max(80),
  module: z.string().trim().min(1).max(40),
  description: z.string().trim().max(255).nullable().optional(),
});
export const updatePermissionSchema = createPermissionSchema.partial();
export type CreatePermissionInput = z.infer<typeof createPermissionSchema>;
export type UpdatePermissionInput = z.infer<typeof updatePermissionSchema>;

export const createRoleSchema = z.object({
  code: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(255).nullable().optional(),
  permissionIds: z.array(id).default([]),
});
export const updateRoleSchema = createRoleSchema.partial();
export type CreateRoleInput = z.infer<typeof createRoleSchema>;
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;

export const EMPLOYEE_STATUSES = ['ACTIVE', 'ON_LEAVE', 'TERMINATED'] as const;

export const employeeListQuerySchema = listQuerySchema.extend({
  branchId: optionalIdQuery,
  roleId: optionalIdQuery,
});
export type EmployeeListQuery = z.infer<typeof employeeListQuerySchema>;

const employeeBase = z.object({
  branchId: id,
  roleId: id,
  code: z.string().trim().min(1).max(20),
  fullName: z.string().trim().min(1).max(120),
  phone,
  email: z.email(),
  hireDate: isoDate,
  hourlyRate: z.number().min(0),
  status: z.enum(EMPLOYEE_STATUSES).default('ACTIVE'),
});
const password = z.string().min(8).max(100);
export const createEmployeeSchema = employeeBase.extend({ password });
export const updateEmployeeSchema = employeeBase.partial().extend({ password: password.optional() });
export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;

export const branchScopedQuerySchema = listQuerySchema.extend({ branchId: optionalIdQuery });
export type BranchScopedQuery = z.infer<typeof branchScopedQuerySchema>;

export const createShiftSchema = z.object({
  branchId: id,
  name: z.string().trim().min(1).max(60),
  startTime: time,
  endTime: time,
});
export const updateShiftSchema = createShiftSchema.partial();
export type CreateShiftInput = z.infer<typeof createShiftSchema>;
export type UpdateShiftInput = z.infer<typeof updateShiftSchema>;

export const attendanceListQuerySchema = listQuerySchema.extend({
  employeeId: optionalIdQuery,
  branchId: optionalIdQuery,
  date: isoDate.optional(),
});
export type AttendanceListQuery = z.infer<typeof attendanceListQuerySchema>;

export const checkInSchema = z.object({
  employeeId: id,
  shiftId: id,
  note: z.string().trim().max(255).optional(),
});
export type CheckInInput = z.infer<typeof checkInSchema>;
