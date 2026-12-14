import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { IUsersRepository } from '../../domain/repositories/users.repository.interface';
import { UserRecord, UserRole } from '../../domain/types/auth.types';
import { VerifiedEmailGuard } from './verified-email.guard';

function createContext(userId: string): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        user: {
          sub: userId,
          email: 'user@example.com',
          role: UserRole.USER,
          isEmailVerified: false,
        },
      }),
    }),
  } as unknown as ExecutionContext;
}

describe('VerifiedEmailGuard', () => {
  it('blocks unverified or deactivated accounts and allows active verified accounts', async () => {
    const mockUsers: Record<string, UserRecord> = {
      unverified: {
        id: 'unverified',
        name: 'Unverified',
        email: 'unverified@example.com',
        passwordHash: 'hash',
        role: UserRole.USER,
        isActive: true,
        emailVerifiedAt: null,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      deactivated: {
        id: 'deactivated',
        name: 'Deactivated',
        email: 'deactivated@example.com',
        passwordHash: 'hash',
        role: UserRole.USER,
        isActive: false,
        emailVerifiedAt: new Date(),
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      verified: {
        id: 'verified',
        name: 'Verified',
        email: 'verified@example.com',
        passwordHash: 'hash',
        role: UserRole.USER,
        isActive: true,
        emailVerifiedAt: new Date(),
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    };

    const usersRepo: IUsersRepository = {
      findById: async (id) => mockUsers[id] ?? null,
      findAll: async () => Object.values(mockUsers),
      updateIsActive: async () => null,
      softDeleteById: async () => false,
    };

    const guard = new VerifiedEmailGuard(usersRepo);

    await expect(guard.canActivate(createContext('unverified'))).rejects.toThrow(
      ForbiddenException,
    );
    await expect(guard.canActivate(createContext('deactivated'))).rejects.toThrow(
      ForbiddenException,
    );
    await expect(guard.canActivate(createContext('verified'))).resolves.toBe(true);
  });
});
