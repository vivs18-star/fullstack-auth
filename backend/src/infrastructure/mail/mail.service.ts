import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;
  private readonly fromAddress: string;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('SMTP_HOST');
    const port = Number(this.configService.get<string>('SMTP_PORT', '587'));
    const secure = this.configService.get<string>('SMTP_SECURE') === 'true';
    const user = this.configService.get<string>('SMTP_USER')?.trim();
    const pass = this.configService.get<string>('SMTP_PASS')?.replace(/\s+/g, '');

    this.fromAddress =
      this.configService.get<string>('SMTP_FROM') ||
      user ||
      'noreply@example.com';

    if (host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure,
        auth: { user, pass },
      });
    } else {
      this.transporter = null;
    }
  }

  async sendVerificationOtp(to: string, otp: string): Promise<void> {
    if (!this.transporter) {
      this.logger.log(
        `[MOCK EMAIL] Verification OTP for ${to}: ${otp} (expires in 10 minutes)`,
      );
      return;
    }

    await this.transporter.sendMail({
      from: this.fromAddress,
      to,
      subject: 'Your Email Verification OTP',
      text: `Your verification OTP is: ${otp}\nThis code expires in 10 minutes.`,
      html: `<p>Your verification OTP is: <strong style="font-size:18px;letter-spacing:2px;">${otp}</strong></p><p>This code expires in 10 minutes.</p>`,
    });
    this.logger.log(`Sent verification OTP email to ${to}`);
  }

  async sendPasswordResetLink(to: string, resetLink: string): Promise<void> {
    if (!this.transporter) {
      this.logger.log(`[MOCK EMAIL] Password reset link for ${to}: ${resetLink}`);
      return;
    }

    await this.transporter.sendMail({
      from: this.fromAddress,
      to,
      subject: 'Reset Your Password',
      text: `Reset your password using this link (valid for 1 hour): ${resetLink}`,
      html: `<p>Click the link below to reset your password (valid for 1 hour):</p><p><a href="${resetLink}">${resetLink}</a></p>`,
    });
    this.logger.log(`Sent password reset email to ${to}`);
  }
}
