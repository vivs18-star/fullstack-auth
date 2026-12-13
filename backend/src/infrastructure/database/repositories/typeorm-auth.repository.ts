import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateRefreshTokenInput,
  CreateUserInput,
  IAuthRepository,
} from '../../../domain/repositories/auth.repository.interface';
import { RefreshTokenRecord, UserRecord, UserRole } from '../../../domain/types/auth.types';
import { RefreshTokenEntity } from '../entities/refresh-token.entity';
import { UserEntity } from '../entities/user.entity';

@Injectable()
export class TypeOrmAuthRepository implements IAuthRepository {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
    @InjectRepository(RefreshTokenEntity)
    private readonly refreshTokensRepository: Repository<RefreshTokenEntity>,
  ) {}

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async createUser(input: CreateUserInput): Promise<UserRecord> {
    const entity = this.usersRepository.create({
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role ?? UserRole.USER,
    });
    return this.usersRepository.save(entity);
  }

  async createRefreshToken(input: CreateRefreshTokenInput): Promise<RefreshTokenRecord> {
    const entity = this.refreshTokensRepository.create({
      tokenHash: input.tokenHash,
      userId: input.userId,
      expiresAt: input.expiresAt,
      revokedAt: null,
    });
    return this.refreshTokensRepository.save(entity);
  }

  async findRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    return this.refreshTokensRepository.findOne({ where: { tokenHash } });
  }

  async revokeRefreshTokenById(id: string): Promise<void> {
    await this.refreshTokensRepository.update({ id }, { revokedAt: new Date() });
  }

  async revokeRefreshTokenByHash(tokenHash: string): Promise<void> {
    await this.refreshTokensRepository
      .createQueryBuilder()
      .update(RefreshTokenEntity)
      .set({ revokedAt: new Date() })
      .where('token_hash = :tokenHash AND revoked_at IS NULL', { tokenHash })
      .execute();
  }
}
