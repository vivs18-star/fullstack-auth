import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomUUID } from 'crypto';
import {
  AUTH_REPOSITORY,
  IAuthRepository,
} from '../../domain/repositories/auth.repository.interface';
import {
  AuthTokens,
  JwtPayload,
  PublicUser,
  toPublicUser,
  UserRecord,
  UserRole,
} from '../../domain/types/auth.types';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { LoginRateLimitService } from './login-rate-limit.service';

export interface AuthSessionResult {
  user: PublicUser;
  tokens: AuthTokens;
}

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const BCRYPT_SALT_ROUNDS = 12;

@Injectable()
export class AuthService {
  constructor(
    @Inject(AUTH_REPOSITORY)
    private readonly authRepository: IAuthRepository,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly loginRateLimitService: LoginRateLimitService,
  ) {}

  async register(dto: RegisterDto): Promise<PublicUser> {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.authRepository.findUserByEmail(email);

    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);
    const createdUser = await this.authRepository.createUser({
      name: dto.name.trim(),
      email,
      passwordHash,
      role: UserRole.USER,
    });

    return toPublicUser(createdUser);
  }

  async login(dto: LoginDto, clientIp: string): Promise<AuthSessionResult> {
    const email = dto.email.trim().toLowerCase();
    this.loginRateLimitService.assertAllowed(clientIp, email);

    const user = await this.authRepository.findUserByEmail(email);
    const isPasswordValid = user
      ? await bcrypt.compare(dto.password, user.passwordHash)
      : false;

    if (!user || !isPasswordValid) {
      this.loginRateLimitService.recordFailure(clientIp, email);
      throw new UnauthorizedException('Invalid email or password');
    }

    this.loginRateLimitService.reset(clientIp, email);
    const tokens = await this.issueSessionTokens(user);

    return {
      user: toPublicUser(user),
      tokens,
    };
  }

  async refresh(refreshToken?: string): Promise<AuthSessionResult> {
    if (!refreshToken || refreshToken.trim().length === 0) {
      throw new BadRequestException('Refresh token is required');
    }

    const payload = await this.verifyRefreshJwt(refreshToken);
    const tokenHash = this.hashToken(refreshToken);
    const storedToken = await this.authRepository.findRefreshTokenByHash(tokenHash);

    if (
      !storedToken ||
      storedToken.revokedAt !== null ||
      storedToken.expiresAt.getTime() <= Date.now()
    ) {
      throw new UnauthorizedException('Refresh token is invalid or has been revoked');
    }

    const user = await this.authRepository.findUserById(payload.sub);
    if (!user) {
      await this.authRepository.revokeRefreshTokenById(storedToken.id);
      throw new UnauthorizedException('User associated with token no longer exists');
    }

    // Rotate refresh token: revoke the used token and issue a fresh pair
    await this.authRepository.revokeRefreshTokenById(storedToken.id);
    const tokens = await this.issueSessionTokens(user);

    return {
      user: toPublicUser(user),
      tokens,
    };
  }

  async logout(refreshToken?: string): Promise<void> {
    if (!refreshToken || refreshToken.trim().length === 0) {
      return;
    }

    const tokenHash = this.hashToken(refreshToken);
    await this.authRepository.revokeRefreshTokenByHash(tokenHash);
  }

  private async issueSessionTokens(user: UserRecord): Promise<AuthTokens> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessSecret = this.configService.get<string>(
      'JWT_ACCESS_SECRET',
      'dev-access-secret-change-in-production',
    );
    const refreshSecret = this.configService.get<string>(
      'JWT_REFRESH_SECRET',
      'dev-refresh-secret-change-in-production',
    );
    const accessExpiresIn = this.configService.get<string>(
      'JWT_ACCESS_EXPIRES_IN',
      '15m',
    );
    const refreshExpiresIn = this.configService.get<string>(
      'JWT_REFRESH_EXPIRES_IN',
      '7d',
    );

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: accessSecret,
        expiresIn: accessExpiresIn,
      }),
      this.jwtService.signAsync(
        { ...payload, jti: randomUUID() },
        {
          secret: refreshSecret,
          expiresIn: refreshExpiresIn,
        },
      ),
    ]);

    await this.authRepository.createRefreshToken({
      tokenHash: this.hashToken(refreshToken),
      userId: user.id,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    });

    return { accessToken, refreshToken };
  }

  private async verifyRefreshJwt(token: string): Promise<JwtPayload> {
    try {
      const refreshSecret = this.configService.get<string>(
        'JWT_REFRESH_SECRET',
        'dev-refresh-secret-change-in-production',
      );
      return await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: refreshSecret,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
