import {
  EmailVerificationTokenRecord,
  PasswordResetTokenRecord,
  RefreshTokenRecord,
  UserRecord,
  UserRole,
} from '../types/auth.types';

export const AUTH_REPOSITORY = Symbol('AUTH_REPOSITORY');

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role?: UserRole;
  emailVerifiedAt?: Date | null;
}

export interface CreateRefreshTokenInput {
  tokenHash: string;
  userId: string;
  expiresAt: Date;
}

export interface CreateTokenInput {
  tokenHash: string;
  userId: string;
  expiresAt: Date;
}

export interface IAuthRepository {
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  createUser(input: CreateUserInput): Promise<UserRecord>;
  markUserEmailVerified(userId: string, verifiedAt: Date): Promise<UserRecord | null>;
  updateUserPassword(userId: string, passwordHash: string): Promise<void>;

  createRefreshToken(input: CreateRefreshTokenInput): Promise<RefreshTokenRecord>;
  findRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenRecord | null>;
  revokeRefreshTokenById(id: string): Promise<void>;
  revokeRefreshTokenByHash(tokenHash: string): Promise<void>;
  revokeAllUserRefreshTokens(userId: string): Promise<void>;

  createEmailVerificationToken(
    input: CreateTokenInput,
  ): Promise<EmailVerificationTokenRecord>;
  findEmailVerificationTokenByHash(
    tokenHash: string,
  ): Promise<EmailVerificationTokenRecord | null>;
  markEmailVerificationTokenUsed(id: string): Promise<void>;
  invalidateUserEmailVerificationTokens(userId: string): Promise<void>;

  createPasswordResetToken(
    input: CreateTokenInput,
  ): Promise<PasswordResetTokenRecord>;
  findPasswordResetTokenByHash(
    tokenHash: string,
  ): Promise<PasswordResetTokenRecord | null>;
  markPasswordResetTokenUsed(id: string): Promise<void>;
}
