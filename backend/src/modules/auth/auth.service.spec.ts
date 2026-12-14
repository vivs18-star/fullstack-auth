import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import {
  CreateRefreshTokenInput,
  CreateTokenInput,
  CreateUserInput,
  IAuthRepository,
} from '../../domain/repositories/auth.repository.interface';
import {
  EmailVerificationTokenRecord,
  PasswordResetTokenRecord,
  RefreshTokenRecord,
  UserRecord,
  UserRole,
} from '../../domain/types/auth.types';
import { MailService } from '../../infrastructure/mail/mail.service';
import { AuthService } from './auth.service';
import { LoginRateLimitService } from './login-rate-limit.service';

class InMemoryAuthRepository implements IAuthRepository {
  users: UserRecord[] = [];
  refreshTokens: RefreshTokenRecord[] = [];
  verificationTokens: EmailVerificationTokenRecord[] = [];
  passwordResetTokens: PasswordResetTokenRecord[] = [];

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    return this.users.find((u) => u.email === email) ?? null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    return (
      this.users.find((u) => u.id === id && u.deletedAt === null) ?? null
    );
  }

  async createUser(input: CreateUserInput): Promise<UserRecord> {
    const now = new Date();
    const user: UserRecord = {
      id: randomUUID(),
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role ?? UserRole.USER,
      isActive: true,
      emailVerifiedAt: input.emailVerifiedAt ?? null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.users.push(user);
    return user;
  }

  async markUserEmailVerified(
    userId: string,
    verifiedAt: Date,
  ): Promise<UserRecord | null> {
    const user = this.users.find((u) => u.id === userId && u.deletedAt === null);
    if (!user) {
      return null;
    }
    user.emailVerifiedAt = verifiedAt;
    return user;
  }

  async updateUserPassword(userId: string, passwordHash: string): Promise<void> {
    const user = this.users.find((u) => u.id === userId && u.deletedAt === null);
    if (user) {
      user.passwordHash = passwordHash;
    }
  }

  async createRefreshToken(
    input: CreateRefreshTokenInput,
  ): Promise<RefreshTokenRecord> {
    const now = new Date();
    const record: RefreshTokenRecord = {
      id: randomUUID(),
      tokenHash: input.tokenHash,
      userId: input.userId,
      expiresAt: input.expiresAt,
      revokedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.refreshTokens.push(record);
    return record;
  }

  async findRefreshTokenByHash(
    tokenHash: string,
  ): Promise<RefreshTokenRecord | null> {
    return this.refreshTokens.find((t) => t.tokenHash === tokenHash) ?? null;
  }

  async revokeRefreshTokenById(id: string): Promise<void> {
    const token = this.refreshTokens.find((t) => t.id === id);
    if (token) {
      token.revokedAt = new Date();
    }
  }

  async revokeRefreshTokenByHash(tokenHash: string): Promise<void> {
    const token = this.refreshTokens.find(
      (t) => t.tokenHash === tokenHash && t.revokedAt === null,
    );
    if (token) {
      token.revokedAt = new Date();
    }
  }

  async revokeAllUserRefreshTokens(userId: string): Promise<void> {
    for (const token of this.refreshTokens) {
      if (token.userId === userId && token.revokedAt === null) {
        token.revokedAt = new Date();
      }
    }
  }

  async createEmailVerificationToken(
    input: CreateTokenInput,
  ): Promise<EmailVerificationTokenRecord> {
    const now = new Date();
    const record: EmailVerificationTokenRecord = {
      id: randomUUID(),
      tokenHash: input.tokenHash,
      userId: input.userId,
      expiresAt: input.expiresAt,
      usedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.verificationTokens.push(record);
    return record;
  }

  async findEmailVerificationTokenByHash(
    tokenHash: string,
  ): Promise<EmailVerificationTokenRecord | null> {
    return (
      this.verificationTokens.find((t) => t.tokenHash === tokenHash) ?? null
    );
  }

  async markEmailVerificationTokenUsed(id: string): Promise<void> {
    const token = this.verificationTokens.find((t) => t.id === id);
    if (token) {
      token.usedAt = new Date();
    }
  }

  async invalidateUserEmailVerificationTokens(userId: string): Promise<void> {
    for (const token of this.verificationTokens) {
      if (token.userId === userId && token.usedAt === null) {
        token.usedAt = new Date();
      }
    }
  }

  async createPasswordResetToken(
    input: CreateTokenInput,
  ): Promise<PasswordResetTokenRecord> {
    const now = new Date();
    const record: PasswordResetTokenRecord = {
      id: randomUUID(),
      tokenHash: input.tokenHash,
      userId: input.userId,
      expiresAt: input.expiresAt,
      usedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.passwordResetTokens.push(record);
    return record;
  }

  async findPasswordResetTokenByHash(
    tokenHash: string,
  ): Promise<PasswordResetTokenRecord | null> {
    return (
      this.passwordResetTokens.find((t) => t.tokenHash === tokenHash) ?? null
    );
  }

  async markPasswordResetTokenUsed(id: string): Promise<void> {
    const token = this.passwordResetTokens.find((t) => t.id === id);
    if (token) {
      token.usedAt = new Date();
    }
  }
}

describe('AuthService', () => {
  let authService: AuthService;
  let repository: InMemoryAuthRepository;
  let logSpy: jest.SpyInstance;

  beforeEach(() => {
    repository = new InMemoryAuthRepository();
    logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});

    const configService = new ConfigService({
      FRONTEND_URL: 'http://localhost:3000',
      JWT_ACCESS_SECRET: 'test-access-secret-key',
      JWT_REFRESH_SECRET: 'test-refresh-secret-key',
      JWT_ACCESS_EXPIRES_IN: '15m',
      JWT_REFRESH_EXPIRES_IN: '7d',
      LOGIN_RATE_LIMIT_MAX_ATTEMPTS: '3',
      LOGIN_RATE_LIMIT_WINDOW_MS: '60000',
    });
    const jwtService = new JwtService({});
    const rateLimiter = new LoginRateLimitService(configService);
    const mailService = new MailService(configService);

    authService = new AuthService(
      repository,
      jwtService,
      configService,
      rateLimiter,
      mailService,
    );
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  function extractResetTokenFromLastLog(): string {
    const lastCall = logSpy.mock.calls[logSpy.mock.calls.length - 1];
    const message = String(lastCall?.[0] ?? '');
    const match = message.match(/token=([a-f0-9]+)/);
    if (!match) {
      throw new Error(`Token not found in log message: ${message}`);
    }
    return match[1];
  }

  function extractOtpFromLastLog(): string {
    const lastCall = logSpy.mock.calls[logSpy.mock.calls.length - 1];
    const message = String(lastCall?.[0] ?? '');
    const match = message.match(/:\s*(\d{6})\b/);
    if (!match) {
      throw new Error(`OTP not found in log message: ${message}`);
    }
    return match[1];
  }

  it('registers a new user with a hashed password, logs verification link, and rejects duplicate emails', async () => {
    const created = await authService.register({
      name: 'Alice',
      email: 'Alice@Example.com',
      password: 'Password123',
    });

    expect(created.email).toBe('alice@example.com');
    expect(created.role).toBe(UserRole.USER);
    expect(created.isActive).toBe(true);
    expect(created.isEmailVerified).toBe(false);
    expect(repository.users[0].passwordHash).not.toBe('Password123');
    expect(repository.verificationTokens).toHaveLength(1);

    await expect(
      authService.register({
        name: 'Alice Duplicate',
        email: 'alice@example.com',
        password: 'Password123',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('logs in with valid credentials and rejects wrong password or deactivated users', async () => {
    const created = await authService.register({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123',
    });

    await expect(
      authService.login(
        { email: 'bob@example.com', password: 'WrongPassword1' },
        '127.0.0.1',
      ),
    ).rejects.toThrow(UnauthorizedException);

    const session = await authService.login(
      { email: 'bob@example.com', password: 'Password123' },
      '127.0.0.1',
    );

    expect(session.user.email).toBe('bob@example.com');
    expect(session.tokens.accessToken).toBeTruthy();

    repository.users.find((u) => u.id === created.id)!.isActive = false;

    await expect(
      authService.login(
        { email: 'bob@example.com', password: 'Password123' },
        '127.0.0.1',
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rotates refresh token on refresh and rejects refresh after logout', async () => {
    await authService.register({
      name: 'Carol',
      email: 'carol@example.com',
      password: 'Password123',
    });

    const loginResult = await authService.login(
      { email: 'carol@example.com', password: 'Password123' },
      '127.0.0.1',
    );

    const refreshed = await authService.refresh(loginResult.tokens.refreshToken);
    expect(refreshed.tokens.accessToken).toBeTruthy();
    expect(refreshed.tokens.refreshToken).not.toBe(
      loginResult.tokens.refreshToken,
    );

    await expect(
      authService.refresh(loginResult.tokens.refreshToken),
    ).rejects.toThrow(UnauthorizedException);

    await authService.logout(refreshed.tokens.refreshToken);
    await expect(
      authService.refresh(refreshed.tokens.refreshToken),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('blocks login attempts after exceeding the failed attempt limit', async () => {
    await authService.register({
      name: 'Dave',
      email: 'dave@example.com',
      password: 'Password123',
    });

    for (let i = 0; i < 3; i += 1) {
      await expect(
        authService.login(
          { email: 'dave@example.com', password: 'BadPassword1' },
          '10.0.0.5',
        ),
      ).rejects.toThrow(UnauthorizedException);
    }

    try {
      await authService.login(
        { email: 'dave@example.com', password: 'Password123' },
        '10.0.0.5',
      );
      fail('Expected TooManyRequests exception');
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  });

  it('verifies user email via 6-digit OTP once, allows admin regeneration, and invalidates old OTPs', async () => {
    const user = await authService.register({
      name: 'Eve',
      email: 'eve@example.com',
      password: 'Password123',
    });

    const firstOtp = extractOtpFromLastLog();
    const resent = await authService.adminResendVerification(user.id);
    const secondOtp = resent.otp;

    if (firstOtp !== secondOtp) {
      await expect(
        authService.verifyEmail('eve@example.com', firstOtp),
      ).rejects.toThrow(BadRequestException);
    }

    const verifiedUser = await authService.verifyEmail(
      'eve@example.com',
      secondOtp,
    );
    expect(verifiedUser.isEmailVerified).toBe(true);
    expect(verifiedUser.emailVerifiedAt).toBeInstanceOf(Date);

    await expect(
      authService.verifyEmail('eve@example.com', secondOtp),
    ).rejects.toThrow(BadRequestException);
  });

  it('resets password via token, revokes active refresh tokens, and rejects token reuse', async () => {
    await authService.register({
      name: 'Frank',
      email: 'frank@example.com',
      password: 'OldPassword1',
    });

    const initialLogin = await authService.login(
      { email: 'frank@example.com', password: 'OldPassword1' },
      '127.0.0.1',
    );

    await authService.forgotPassword('frank@example.com');
    const resetToken = extractResetTokenFromLastLog();

    await authService.resetPassword(resetToken, 'NewPassword1');

    await expect(
      authService.login(
        { email: 'frank@example.com', password: 'OldPassword1' },
        '127.0.0.1',
      ),
    ).rejects.toThrow(UnauthorizedException);

    await expect(
      authService.refresh(initialLogin.tokens.refreshToken),
    ).rejects.toThrow(UnauthorizedException);

    const newLogin = await authService.login(
      { email: 'frank@example.com', password: 'NewPassword1' },
      '127.0.0.1',
    );
    expect(newLogin.user.email).toBe('frank@example.com');

    await expect(
      authService.resetPassword(resetToken, 'AnotherPass1'),
    ).rejects.toThrow(BadRequestException);
  });
});
