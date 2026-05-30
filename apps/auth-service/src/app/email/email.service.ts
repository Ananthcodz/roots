import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly transporter: nodemailer.Transporter;
  private readonly from: string;
  private readonly appUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.from = configService.get<string>('SMTP_FROM', 'noreply@roots.app');
    this.appUrl = configService.get<string>('APP_URL', 'http://localhost:5173');

    this.transporter = nodemailer.createTransport({
      host: configService.get<string>('SMTP_HOST', 'smtp.ethereal.email'),
      port: configService.get<number>('SMTP_PORT', 587),
      secure: configService.get<number>('SMTP_PORT', 587) === 465,
      auth: {
        user: configService.get<string>('SMTP_USER', ''),
        pass: configService.get<string>('SMTP_PASS', ''),
      },
    });
  }

  async sendPasswordReset(to: string, token: string): Promise<void> {
    const resetUrl = `${this.appUrl}/reset-password?token=${token}`;
    try {
      await this.transporter.sendMail({
        from: this.from,
        to,
        subject: 'Reset Your Password — Roots',
        html: `
          <p>You requested a password reset.</p>
          <p><a href="${resetUrl}">Click here to reset your password</a></p>
          <p>This link expires in 15 minutes. If you did not request this, ignore this email.</p>
        `,
      });
    } catch (err) {
      // Log but don't throw — prevents email timing attacks
      this.logger.error(`Failed to send password reset email to ${to}`, err);
    }
  }

  async sendEmailVerification(to: string, token: string): Promise<void> {
    const verifyUrl = `${this.appUrl}/verify-email?token=${token}`;
    try {
      await this.transporter.sendMail({
        from: this.from,
        to,
        subject: 'Verify Your Email — Roots',
        html: `
          <p>Welcome to Roots! Please verify your email address.</p>
          <p><a href="${verifyUrl}">Click here to verify your email</a></p>
          <p>This link expires in 24 hours.</p>
        `,
      });
    } catch (err) {
      this.logger.error(`Failed to send verification email to ${to}`, err);
    }
  }
}
