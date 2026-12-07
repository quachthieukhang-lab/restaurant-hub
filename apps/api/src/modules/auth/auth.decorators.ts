import {
  createParamDecorator,
  type ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import type { AuthUserDto, PermissionCode } from '@restaurant-hub/shared';

export const IS_PUBLIC = 'auth:public';
export const ROUTE_PERMISSION = 'auth:route-permission';
export const WRITE_PERMISSION = 'auth:write-permission';
export const KEEP_BODY_EMPLOYEE = 'auth:keep-body-employee';

/** Route không cần đăng nhập. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Route (kể cả GET) cần quyền này. Ưu tiên hơn `WritePermission` của controller. */
export const RequirePermission = (code: PermissionCode) =>
  SetMetadata(ROUTE_PERMISSION, code);

/**
 * Đặt trên controller: mọi route ghi (POST/PUT/PATCH/DELETE) cần quyền này.
 * Route GET chỉ cần đăng nhập.
 */
export const WritePermission = (code: PermissionCode) =>
  SetMetadata(WRITE_PERMISSION, code);

/**
 * Mặc định guard ghi đè `employeeId` trong body bằng người đang đăng nhập
 * để không ai thao tác dưới tên người khác. Dùng decorator này khi body
 * được phép chỉ định nhân viên khác (vd quản lý chấm công hộ).
 */
export const AllowBodyEmployeeId = () => SetMetadata(KEEP_BODY_EMPLOYEE, true);

export interface AuthenticatedRequest {
  method: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  ip?: string;
  user?: AuthUserDto;
}

export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext): AuthUserDto | undefined =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().user,
);
