import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateRefreshTokenInput,
  CreateTokenInput,
  CreateUserInput,
  IAuthRepository,
} from '../../../domain/repositories/auth.repository.interface';
import {
  EmailVerificationTokenRecord,
  PasswordResetTokenRecord,
  RefreshTokenRecord,
  UserRecord,
  UserRole,
} from '../../../domain/types/auth.types';
import { EmailVerificationTokenEntity } from '../entities/email-verification-token.entity';
import { PasswordResetTokenEntity } from '../entities/password-reset-token.entity';
import { RefreshTokenEntity } from '../entities/refresh-token.entity';
import { UserEntity } from '../entities/user.entity';

@Injectable()
export class TypeOrmAuthRepository implements IAuthRepository {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
    @InjectRepository(RefreshTokenEntity)
    private readonly refreshTokensRepository: Repository<RefreshTokenEntity>,
    @InjectRepository(EmailVerificationTokenEntity)
    private readonly verificationTokensRepository: Repository<EmailVerificationTokenEntity>,
    @InjectRepository(PasswordResetTokenEntity)
    private readonly passwordResetTokensRepository: Repository<PasswordResetTokenEntity>,
  ) {}

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    return this.usersRepository.findOne({ where: { email }, withDeleted: true });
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
      emailVerifiedAt: input.emailVerifiedAt ?? null,
    });
    return this.usersRepository.save(entity);
  }

  async markUserEmailVerified(
    userId: string,
    verifiedAt: Date,
  ): Promise<UserRecord | null> {
    await this.usersRepository.update({ id: userId }, { emailVerifiedAt: verifiedAt });
    return this.findUserById(userId);
  }

  async updateUserPassword(userId: string, passwordHash: string): Promise<void> {
    await this.usersRepository.update({ id: userId }, { passwordHash });
  }

  async createRefreshToken(
    input: CreateRefreshTokenInput,
  ): Promise<RefreshTokenRecord> {
    const entity = this.refreshTokensRepository.create({
      tokenHash: input.tokenHash,
      userId: input.userId,
      expiresAt: input.expiresAt,
      revokedAt: null,
    });
    return this.refreshTokensRepository.save(entity);
  }

  async findRefreshTokenByHash(
    tokenHash: string,
  ): Promise<RefreshTokenRecord | null> {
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

  async revokeAllUserRefreshTokens(userId: string): Promise<void> {
    await this.refreshTokensRepository
      .createQueryBuilder()
      .update(RefreshTokenEntity)
      .set({ revokedAt: new Date() })
      .where('user_id = :userId AND revoked_at IS NULL', { userId })
      .execute();
  }

  async createEmailVerificationToken(
    input: CreateTokenInput,
  ): Promise<EmailVerificationTokenRecord> {
    const entity = this.verificationTokensRepository.create({
      tokenHash: input.tokenHash,
      userId: input.userId,
      expiresAt: input.expiresAt,
      usedAt: null,
    });
    return this.verificationTokensRepository.save(entity);
  }

  async findEmailVerificationTokenByHash(
    tokenHash: string,
  ): Promise<EmailVerificationTokenRecord | null> {
    return this.verificationTokensRepository.findOne({ where: { tokenHash } });
  }

  async markEmailVerificationTokenUsed(id: string): Promise<void> {
    await this.verificationTokensRepository.update(
      { id },
      { usedAt: new Date() },
    );
  }

  async invalidateUserEmailVerificationTokens(userId: string): Promise<void> {
    await this.verificationTokensRepository
      .createQueryBuilder()
      .update(EmailVerificationTokenEntity)
      .set({ usedAt: new Date() })
      .where('user_id = :userId AND used_at IS NULL', { userId })
      .execute();
  }

  async createPasswordResetToken(
    input: CreateTokenInput,
  ): Promise<PasswordResetTokenRecord> {
    const entity = this.passwordResetTokensRepository.create({
      tokenHash: input.tokenHash,
      userId: input.userId,
      expiresAt: input.expiresAt,
      usedAt: null,
    });
    return this.passwordResetTokensRepository.save(entity);
  }

  async findPasswordResetTokenByHash(
    tokenHash: string,
  ): Promise<PasswordResetTokenRecord | null> {
    return this.passwordResetTokensRepository.findOne({ where: { tokenHash } });
  }

  async markPasswordResetTokenUsed(id: string): Promise<void> {
    await this.passwordResetTokensRepository.update(
      { id },
      { usedAt: new Date() },
    );
  }
}
