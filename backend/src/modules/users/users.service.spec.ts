import { BadRequestException } from '@nestjs/common';
import { IAuthRepository } from '../../domain/repositories/auth.repository.interface';
import { IUsersRepository } from '../../domain/repositories/users.repository.interface';
import { UserRecord, UserRole } from '../../domain/types/auth.types';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let usersService: UsersService;
  let users: UserRecord[];
  let revokedUsers: string[];

  beforeEach(() => {
    const now = new Date();
    users = [
      {
        id: 'admin-1',
        name: 'Admin',
        email: 'admin@example.com',
        passwordHash: 'hash',
        role: UserRole.ADMIN,
        isActive: true,
        emailVerifiedAt: now,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'user-1',
        name: 'Regular User',
        email: 'user@example.com',
        passwordHash: 'hash',
        role: UserRole.USER,
        isActive: true,
        emailVerifiedAt: now,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ];
    revokedUsers = [];

    const usersRepo: IUsersRepository = {
      findById: async (id) =>
        users.find((u) => u.id === id && u.deletedAt === null) ?? null,
      findAll: async () => users.filter((u) => u.deletedAt === null),
      updateIsActive: async (id, isActive) => {
        const user = users.find((u) => u.id === id && u.deletedAt === null);
        if (!user) return null;
        user.isActive = isActive;
        return user;
      },
      softDeleteById: async (id) => {
        const user = users.find((u) => u.id === id && u.deletedAt === null);
        if (!user) return false;
        user.isActive = false;
        user.deletedAt = new Date();
        return true;
      },
    };

    const authRepo = {
      revokeAllUserRefreshTokens: async (userId: string) => {
        revokedUsers.push(userId);
      },
    } as unknown as IAuthRepository;

    usersService = new UsersService(usersRepo, authRepo);
  });

  it('deactivates and reactivates users while revoking tokens and preventing self-deactivation', async () => {
    await expect(
      usersService.updateUserStatus('admin-1', 'admin-1', false),
    ).rejects.toThrow(BadRequestException);

    const deactivated = await usersService.updateUserStatus(
      'user-1',
      'admin-1',
      false,
    );
    expect(deactivated.isActive).toBe(false);
    expect(revokedUsers).toContain('user-1');

    const reactivated = await usersService.updateUserStatus(
      'user-1',
      'admin-1',
      true,
    );
    expect(reactivated.isActive).toBe(true);
  });

  it('soft-deletes users, revokes tokens, and prevents self-deletion', async () => {
    await expect(
      usersService.softDeleteUser('admin-1', 'admin-1'),
    ).rejects.toThrow(BadRequestException);

    await usersService.softDeleteUser('user-1', 'admin-1');

    expect(revokedUsers).toContain('user-1');
    expect(users.find((u) => u.id === 'user-1')?.deletedAt).toBeInstanceOf(Date);
    expect(await usersService.listUsers()).toHaveLength(1);
  });
});
