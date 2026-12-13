import { Inject, Injectable, NotFoundException } from '@nestjs/common';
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
  ) {}

  async getProfile(userId: string): Promise<PublicUser> {
    const user = await this.usersRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return toPublicUser(user);
  }

  async listUsers(): Promise<PublicUser[]> {
    const users = await this.usersRepository.findAll();
    return users.map(toPublicUser);
  }
}
