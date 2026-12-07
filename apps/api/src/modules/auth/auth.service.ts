import { Injectable } from '@nestjs/common';
import type { AuthUserDto, PermissionCode } from '@restaurant-hub/shared';
import { hashPassword, verifyPassword } from '../../common/password.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

const USER_SHAPE = {
  select: {
    id: true,
    code: true,
    fullName: true,
    email: true,
    status: true,
    sessionVersion: true,
    branchId: true,
    branch: { select: { name: true } },
    role: {
      select: {
        code: true,
        name: true,
        permissions: { select: { permission: { select: { code: true } } } },
      },
    },
  },
} as const;
type UserRow = Prisma.EmployeeGetPayload<typeof USER_SHAPE>;

const ACTIVE = 'ACTIVE';

/** Người dùng đã xác thực kèm session version để ký token. */
export interface AuthSession {
  user: AuthUserDto;
  sessionVersion: number;
}

function toAuthUser(row: UserRow): AuthUserDto {
  return {
    id: row.id,
    code: row.code,
    fullName: row.fullName,
    email: row.email,
    branchId: row.branchId,
    branchName: row.branch.name,
    roleCode: row.role.code,
    roleName: row.role.name,
    permissions: row.role.permissions.map(
      (rp) => rp.permission.code as PermissionCode,
    ),
  };
}

@Injectable()
export class AuthService {
  /** Hash giả để so khi email không tồn tại, tránh lộ email qua thời gian phản hồi. */
  private dummyHash: Promise<string> | null = null;

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Nhân viên còn làm việc theo id, kèm quyền. `null` nếu không tồn tại, đã nghỉ,
   * hoặc token thuộc phiên đã bị thu hồi (session version khác).
   */
  async findActiveUser(id: number, sessionVersion: number): Promise<AuthUserDto | null> {
    const row = await this.prisma.employee.findUnique({
      where: { id },
      ...USER_SHAPE,
    });
    if (!row || row.status !== ACTIVE || row.sessionVersion !== sessionVersion) return null;
    return toAuthUser(row);
  }

  /** Kiểm tra email + mật khẩu; `null` khi sai hoặc tài khoản không còn hoạt động. */
  async verifyCredentials(email: string, password: string): Promise<AuthSession | null> {
    const row = await this.prisma.employee.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: { ...USER_SHAPE.select, passwordHash: true },
    });
    if (!row) {
      await verifyPassword(password, await this.getDummyHash());
      return null;
    }
    const valid = await verifyPassword(password, row.passwordHash);
    if (!valid || row.status !== ACTIVE) return null;
    return { user: toAuthUser(row), sessionVersion: row.sessionVersion };
  }

  /**
   * Đổi mật khẩu của chính mình. Mọi phiên cũ (thiết bị khác) bị thu hồi;
   * trả session version mới để cấp lại cookie cho thiết bị hiện tại.
   * `null` nếu mật khẩu hiện tại sai.
   */
  async changePassword(userId: number, currentPassword: string, newPassword: string): Promise<number | null> {
    const row = await this.prisma.employee.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });
    if (!row || !(await verifyPassword(currentPassword, row.passwordHash))) return null;
    const updated = await this.prisma.employee.update({
      where: { id: userId },
      data: { passwordHash: await hashPassword(newPassword), sessionVersion: { increment: 1 } },
      select: { sessionVersion: true },
    });
    return updated.sessionVersion;
  }

  /** Đăng xuất khỏi mọi thiết bị (vd nghi bị lộ phiên). */
  async revokeAllSessions(userId: number): Promise<void> {
    await this.prisma.employee.update({
      where: { id: userId },
      data: { sessionVersion: { increment: 1 } },
    });
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= hashPassword('dummy-password-for-timing');
    return this.dummyHash;
  }
}
