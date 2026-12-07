import {
  Controller,
  ForbiddenException,
  type ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthUserDto, PermissionCode } from '@restaurant-hub/shared';
import { AUTH_COOKIE, type AuthConfig } from './auth.config.js';
import {
  AllowBodyEmployeeId,
  type AuthenticatedRequest,
  Public,
  RequirePermission,
  WritePermission,
} from './auth.decorators.js';
import { AuthGuard } from './auth.guard.js';
import { signAuthToken } from './auth-token.js';
import type { AuthService } from './auth.service.js';

const CONFIG: AuthConfig = {
  secret: 'guard-test-secret-0123456789abcdef0123',
  secureCookie: false,
};

function makeUser(permissions: PermissionCode[]): AuthUserDto {
  return {
    id: 3,
    code: 'NV003',
    fullName: 'Thu ngân',
    email: 'nv003@saffronhouse.example',
    branchId: 1,
    branchName: 'Q1',
    roleCode: 'CASHIER',
    roleName: 'Thu ngân',
    permissions,
  };
}

@WritePermission('menu.manage')
@Controller('things')
class ThingsController {
  list(): void {}
  create(): void {}
  @RequirePermission('report.view')
  report(): void {}
  @Public()
  open(): void {}
}

@AllowBodyEmployeeId()
@Controller('attendance')
class AttendanceLikeController {
  checkIn(): void {}
}

function contextFor(
  controller: new () => object,
  handler: string,
  request: AuthenticatedRequest,
): ExecutionContext {
  return {
    getType: () => 'http',
    getClass: () => controller,
    getHandler: () =>
      (controller.prototype as Record<string, unknown>)[handler],
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

function request(
  method: string,
  options: { token?: string; body?: unknown } = {},
): AuthenticatedRequest {
  return {
    method,
    headers: options.token ? { cookie: `${AUTH_COOKIE}=${options.token}` } : {},
    body: options.body,
  };
}

function setup(user: AuthUserDto | null) {
  const findActiveUser = vi.fn().mockResolvedValue(user);
  const guard = new AuthGuard(
    new Reflector(),
    { findActiveUser } as unknown as AuthService,
    CONFIG,
  );
  const token = signAuthToken(
    { sub: 3, exp: Math.floor(Date.now() / 1000) + 600, ver: 2 },
    CONFIG.secret,
  );
  return { guard, token, findActiveUser };
}

describe('AuthGuard', () => {
  it('lets public routes through without a cookie', async () => {
    const { guard } = setup(null);

    await expect(
      guard.canActivate(contextFor(ThingsController, 'open', request('GET'))),
    ).resolves.toBe(true);
  });

  it('returns 401 without a session cookie', async () => {
    const { guard } = setup(makeUser([]));

    await expect(
      guard.canActivate(contextFor(ThingsController, 'list', request('GET'))),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('returns 401 when the employee is no longer active', async () => {
    const { guard, token } = setup(null);

    await expect(
      guard.canActivate(
        contextFor(ThingsController, 'list', request('GET', { token })),
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('allows reads for any signed-in employee', async () => {
    const { guard, token } = setup(makeUser([]));
    const req = request('GET', { token });

    await expect(
      guard.canActivate(contextFor(ThingsController, 'list', req)),
    ).resolves.toBe(true);
    expect(req.user?.id).toBe(3);
  });

  it('returns 403 for a write without the controller permission', async () => {
    const { guard, token } = setup(makeUser(['order.create']));

    await expect(
      guard.canActivate(
        contextFor(
          ThingsController,
          'create',
          request('POST', { token, body: {} }),
        ),
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('allows a write with the controller permission', async () => {
    const { guard, token } = setup(makeUser(['menu.manage']));

    await expect(
      guard.canActivate(
        contextFor(
          ThingsController,
          'create',
          request('POST', { token, body: {} }),
        ),
      ),
    ).resolves.toBe(true);
  });

  it('applies a route permission even on GET', async () => {
    const { guard, token } = setup(makeUser(['menu.manage']));

    await expect(
      guard.canActivate(
        contextFor(ThingsController, 'report', request('GET', { token })),
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('overwrites employeeId in the body with the signed-in employee', async () => {
    const { guard, token } = setup(makeUser(['menu.manage']));
    const body = { name: 'x', employeeId: 999 };
    const req = request('POST', { token, body });

    await guard.canActivate(contextFor(ThingsController, 'create', req));

    expect(req.body).toEqual({ name: 'x', employeeId: 3 });
    expect(body.employeeId).toBe(999);
  });

  it('keeps employeeId when the controller allows it', async () => {
    const { guard, token } = setup(makeUser([]));
    const req = request('POST', { token, body: { employeeId: 5 } });

    await guard.canActivate(
      contextFor(AttendanceLikeController, 'checkIn', req),
    );

    expect(req.body).toEqual({ employeeId: 5 });
  });
});
