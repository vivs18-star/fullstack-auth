import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '../../domain/types/auth.types';
import { RolesGuard } from './roles.guard';

function createMockContext(role?: UserRole): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({
        user: role ? { sub: 'user-1', email: 'test@example.com', role } : undefined,
      }),
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it('allows access when user has the required role and blocks other roles', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([UserRole.ADMIN]),
    } as unknown as Reflector;

    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createMockContext(UserRole.ADMIN))).toBe(true);
    expect(() => guard.canActivate(createMockContext(UserRole.USER))).toThrow(
      ForbiddenException,
    );
  });
});
