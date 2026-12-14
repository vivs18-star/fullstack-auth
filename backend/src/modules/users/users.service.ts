import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AUTH_REPOSITORY,
  IAuthRepository,
} from '../../domain/repositories/auth.repository.interface';
import {
  IUsersRepository,
  USERS_REPOSITORY,
} from '../../domain/repositories/users.repository.interface';
import { PublicUser, toPublicUser } from '../../domain/types/auth.types';

@Injectable()
export class UsersService {
  constructor(
    @Inject(USERS_REPOSITORY)
    private readonly usersRepository: IUsersRepository,
    @Inject(AUTH_REPOSITORY)
    private readonly authRepository: IAuthRepository,
  ) {}

  async getProfile(userId: string): Promise<PublicUser> {
    const user = await this.usersRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (!user.isActive) {
      throw new ForbiddenException(
        'Your account has been deactivated. Please contact an administrator.',
      );
    }
    return toPublicUser(user);
  }

  async listUsers(): Promise<PublicUser[]> {
    const users = await this.usersRepository.findAll();
    return users.map(toPublicUser);
  }

  async updateUserStatus(
    targetUserId: string,
    adminUserId: string,
    isActive: boolean,
  ): Promise<PublicUser> {
    if (targetUserId === adminUserId && !isActive) {
      throw new BadRequestException(
        'You cannot deactivate your own admin account',
      );
    }

    const updated = await this.usersRepository.updateIsActive(
      targetUserId,
      isActive,
    );
    if (!updated) {
      throw new NotFoundException('User not found');
    }

    if (!isActive) {
      await this.authRepository.revokeAllUserRefreshTokens(targetUserId);
    }

    return toPublicUser(updated);
  }

  async softDeleteUser(
    targetUserId: string,
    adminUserId: string,
  ): Promise<void> {
    if (targetUserId === adminUserId) {
      throw new BadRequestException(
        'You cannot delete your own admin account',
      );
    }

    const deleted = await this.usersRepository.softDeleteById(targetUserId);
    if (!deleted) {
      throw new NotFoundException('User not found');
    }

    await this.authRepository.revokeAllUserRefreshTokens(targetUserId);
  }
}
