import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface AttemptBucket {
  count: number;
  resetAt: number;
}

/**
 * In-memory brute-force protection for failed login attempts per IP and IP+email.
 */
@Injectable()
export class LoginRateLimitService {
  private readonly maxAttempts: number;
  private readonly windowMs: number;
  private readonly buckets = new Map<string, AttemptBucket>();

  constructor(private readonly configService: ConfigService) {
    this.maxAttempts = Number(
      this.configService.get<string>('LOGIN_RATE_LIMIT_MAX_ATTEMPTS', '5'),
    );
    this.windowMs = Number(
      this.configService.get<string>('LOGIN_RATE_LIMIT_WINDOW_MS', '900000'),
    );
  }

  assertAllowed(ip: string, email: string): void {
    const now = Date.now();
    this.pruneExpired(now);

    for (const key of this.buildKeys(ip, email)) {
      const bucket = this.buckets.get(key);
      if (bucket && bucket.resetAt > now && bucket.count >= this.maxAttempts) {
        const retrySeconds = Math.ceil((bucket.resetAt - now) / 1000);
        throw new HttpException(
          `Too many failed login attempts. Please try again in ${retrySeconds} seconds.`,
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }
  }

  recordFailure(ip: string, email: string): void {
    const now = Date.now();
    for (const key of this.buildKeys(ip, email)) {
      const existing = this.buckets.get(key);
      if (!existing || existing.resetAt <= now) {
        this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      } else {
        existing.count += 1;
      }
    }
  }

  reset(ip: string, email: string): void {
    this.buckets.delete(`ip-email:${ip}:${email.toLowerCase()}`);
  }

  private buildKeys(ip: string, email: string): string[] {
    const normalizedEmail = email.trim().toLowerCase();
    return [`ip:${ip}`, `ip-email:${ip}:${normalizedEmail}`];
  }

  private pruneExpired(now: number): void {
    if (this.buckets.size < 500) {
      return;
    }
    for (const [key, bucket] of this.buckets.entries()) {
      if (bucket.resetAt <= now) {
        this.buckets.delete(key);
      }
    }
  }
}
