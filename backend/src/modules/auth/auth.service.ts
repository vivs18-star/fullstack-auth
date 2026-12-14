import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes, randomUUID } from 'crypto';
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
const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;
const BCRYPT_SALT_ROUNDS = 12;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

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
      emailVerifiedAt: null,
    });

    await this.sendMockVerificationEmail(createdUser);

    return toPublicUser(createdUser);
  }

  async login(dto: LoginDto, clientIp: string): Promise<AuthSessionResult> {
    const email = dto.email.trim().toLowerCase();
    this.loginRateLimitService.assertAllowed(clientIp, email);

    const user = await this.authRepository.findUserByEmail(email);
    const isPasswordValid =
      user && user.deletedAt === null
        ? await bcrypt.compare(dto.password, user.passwordHash)
        : false;

    if (!user || user.deletedAt !== null || !isPasswordValid) {
      this.loginRateLimitService.recordFailure(clientIp, email);
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isActive) {
      throw new ForbiddenException(
        'Your account has been deactivated. Please contact an administrator.',
      );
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
    if (!user || user.deletedAt !== null) {
      await this.authRepository.revokeRefreshTokenById(storedToken.id);
      throw new UnauthorizedException('User associated with token no longer exists');
    }

    if (!user.isActive) {
      await this.authRepository.revokeRefreshTokenById(storedToken.id);
      throw new ForbiddenException(
        'Your account has been deactivated. Please contact an administrator.',
      );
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

  async verifyEmail(token: string): Promise<PublicUser> {
    const tokenHash = this.hashToken(token.trim());
    const record =
      await this.authRepository.findEmailVerificationTokenByHash(tokenHash);

    if (
      !record ||
      record.usedAt !== null ||
      record.expiresAt.getTime() <= Date.now()
    ) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    const existingUser = await this.authRepository.findUserById(record.userId);
    if (!existingUser || existingUser.deletedAt !== null) {
      throw new BadRequestException('User associated with token no longer exists');
    }
    if (!existingUser.isActive) {
      throw new ForbiddenException('Your account has been deactivated');
    }

    const updatedUser = await this.authRepository.markUserEmailVerified(
      record.userId,
      new Date(),
    );
    if (!updatedUser) {
      throw new BadRequestException('User associated with token no longer exists');
    }

    await this.authRepository.markEmailVerificationTokenUsed(record.id);
    return toPublicUser(updatedUser);
  }

  async resendVerification(userId: string): Promise<void> {
    const user = await this.authRepository.findUserById(userId);
    if (!user || user.deletedAt !== null) {
      throw new UnauthorizedException('User not found');
    }
    if (!user.isActive) {
      throw new ForbiddenException('Your account has been deactivated');
    }
    if (user.emailVerifiedAt !== null) {
      throw new BadRequestException('Email address is already verified');
    }

    await this.sendMockVerificationEmail(user);
  }

  async adminResendVerification(
    targetUserId: string,
  ): Promise<{ email: string; verificationLink: string }> {
    const user = await this.authRepository.findUserById(targetUserId);
    if (!user || user.deletedAt !== null) {
      throw new NotFoundException('User not found');
    }
    if (!user.isActive) {
      throw new BadRequestException(
        'Cannot send verification link to a deactivated user',
      );
    }
    if (user.emailVerifiedAt !== null) {
      throw new BadRequestException('User email is already verified');
    }

    const verificationLink = await this.sendMockVerificationEmail(user);
    return {
      email: user.email,
      verificationLink,
    };
  }

  async forgotPassword(emailInput: string): Promise<void> {
    const email = emailInput.trim().toLowerCase();
    const user = await this.authRepository.findUserByEmail(email);

    // Always succeed silently to prevent account enumeration
    if (!user || user.deletedAt !== null || !user.isActive) {
      return;
    }

    const rawToken = randomBytes(32).toString('hex');
    await this.authRepository.createPasswordResetToken({
      tokenHash: this.hashToken(rawToken),
      userId: user.id,
      expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
    });

    const frontendUrl = this.configService.get<string>(
      'FRONTEND_URL',
      'http://localhost:3000',
    );
    const resetLink = `${frontendUrl}/reset-password?token=${rawToken}`;
    this.logger.log(`[MOCK EMAIL] Password reset link for ${user.email}: ${resetLink}`);
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const tokenHash = this.hashToken(token.trim());
    const record =
      await this.authRepository.findPasswordResetTokenByHash(tokenHash);

    if (
      !record ||
      record.usedAt !== null ||
      record.expiresAt.getTime() <= Date.now()
    ) {
      throw new BadRequestException('Invalid or expired password reset token');
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
    await this.authRepository.updateUserPassword(record.userId, passwordHash);
    await this.authRepository.markPasswordResetTokenUsed(record.id);
    await this.authRepository.revokeAllUserRefreshTokens(record.userId);
  }

  private async sendMockVerificationEmail(user: UserRecord): Promise<string> {
    await this.authRepository.invalidateUserEmailVerificationTokens(user.id);

    const rawToken = randomBytes(32).toString('hex');
    await this.authRepository.createEmailVerificationToken({
      tokenHash: this.hashToken(rawToken),
      userId: user.id,
      expiresAt: new Date(Date.now() + VERIFICATION_TTL_MS),
    });

    const frontendUrl = this.configService.get<string>(
      'FRONTEND_URL',
      'http://localhost:3000',
    );
    const verificationLink = `${frontendUrl}/verify-email?token=${rawToken}`;
    this.logger.log(
      `[MOCK EMAIL] Email verification link for ${user.email}: ${verificationLink}`,
    );
    return verificationLink;
  }

  private async issueSessionTokens(user: UserRecord): Promise<AuthTokens> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      isEmailVerified: user.emailVerifiedAt !== null,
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
