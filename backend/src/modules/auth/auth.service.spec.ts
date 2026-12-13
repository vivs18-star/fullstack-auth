import {
  ConflictException,
  HttpException,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import {
  CreateRefreshTokenInput,
  CreateUserInput,
  IAuthRepository,
} from '../../domain/repositories/auth.repository.interface';
import {
  RefreshTokenRecord,
  UserRecord,
  UserRole,
} from '../../domain/types/auth.types';
import { AuthService } from './auth.service';
import { LoginRateLimitService } from './login-rate-limit.service';

class InMemoryAuthRepository implements IAuthRepository {
  users: UserRecord[] = [];
  refreshTokens: RefreshTokenRecord[] = [];

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    return this.users.find((u) => u.email === email) ?? null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async createUser(input: CreateUserInput): Promise<UserRecord> {
    const now = new Date();
    const user: UserRecord = {
      id: randomUUID(),
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role ?? UserRole.USER,
      createdAt: now,
      updatedAt: now,
    };
    this.users.push(user);
    return user;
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
}

describe('AuthService', () => {
  let authService: AuthService;
  let repository: InMemoryAuthRepository;

  beforeEach(() => {
    repository = new InMemoryAuthRepository();
    const configService = new ConfigService({
      JWT_ACCESS_SECRET: 'test-access-secret-key',
      JWT_REFRESH_SECRET: 'test-refresh-secret-key',
      JWT_ACCESS_EXPIRES_IN: '15m',
      JWT_REFRESH_EXPIRES_IN: '7d',
      LOGIN_RATE_LIMIT_MAX_ATTEMPTS: '3',
      LOGIN_RATE_LIMIT_WINDOW_MS: '60000',
    });
    const jwtService = new JwtService({});
    const rateLimiter = new LoginRateLimitService(configService);

    authService = new AuthService(
      repository,
      jwtService,
      configService,
      rateLimiter,
    );
  });

  it('registers a new user with a hashed password and rejects duplicate emails', async () => {
    const created = await authService.register({
      name: 'Alice',
      email: 'Alice@Example.com',
      password: 'Password123',
    });

    expect(created.email).toBe('alice@example.com');
    expect(created.role).toBe(UserRole.USER);
    expect(repository.users[0].passwordHash).not.toBe('Password123');

    await expect(
      authService.register({
        name: 'Alice Duplicate',
        email: 'alice@example.com',
        password: 'Password123',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('logs in with valid credentials and rejects wrong password', async () => {
    await authService.register({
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
    expect(session.tokens.refreshToken).toBeTruthy();
    expect(repository.refreshTokens).toHaveLength(1);
    expect(repository.refreshTokens[0].tokenHash).not.toBe(
      session.tokens.refreshToken,
    );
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

    // Old rotated token can no longer be reused
    await expect(
      authService.refresh(loginResult.tokens.refreshToken),
    ).rejects.toThrow(UnauthorizedException);

    // Logout revokes the active refresh token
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
});
