import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';
import { escapeHtml } from '../common/utils/escape-html.util';

export interface OrderEmailSummary {
  orderNumber: string;
  total: number;
  items: { name: string; quantity: number; lineTotal: number }[];
}

interface MailOptions {
  to: string;
  subject: string;
  html: string;
}

@Injectable()
export class EmailService {
  private readonly transporter: Transporter;
  private readonly sender: string;
  private readonly logger = new Logger(EmailService.name);

  constructor(config: ConfigService) {
    const user = config.getOrThrow<string>('EMAIL_USER');
    this.sender = `"E-commerce" <${user}>`;
    this.transporter = createTransport({
      service: 'gmail',
      auth: { user, pass: config.getOrThrow<string>('EMAIL_PASS') },
    });
  }

  async send(options: MailOptions): Promise<void> {
    try {
      await this.transporter.sendMail({ from: this.sender, ...options });
    } catch (error) {
      this.logger.error(error instanceof Error ? error.message : String(error));
      throw new InternalServerErrorException('Failed to send email');
    }
  }

  sendConfirmationCode(to: string, code: string, expiresInMinutes: number) {
    return this.send({
      to,
      subject: 'Confirm your email address',
      html: this.codeTemplate('Confirm your email', code, expiresInMinutes),
    });
  }

  sendPasswordResetCode(to: string, code: string, expiresInMinutes: number) {
    return this.send({
      to,
      subject: 'Reset your password',
      html: this.codeTemplate('Reset your password', code, expiresInMinutes),
    });
  }

  sendOrderUpdate(to: string, subject: string, heading: string, order: OrderEmailSummary) {
    const rows = order.items
      .map(
        (item) =>
          `<tr><td>${escapeHtml(item.name)} x ${item.quantity}</td><td style="text-align:right">${item.lineTotal.toFixed(2)}</td></tr>`,
      )
      .join('');
    return this.send({
      to,
      subject,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">
          <h2>${escapeHtml(heading)}</h2>
          <p>Order <strong>${escapeHtml(order.orderNumber)}</strong></p>
          <table style="width:100%;border-collapse:collapse">${rows}
            <tr><td><strong>Total</strong></td><td style="text-align:right"><strong>${order.total.toFixed(2)}</strong></td></tr>
          </table>
        </div>`,
    });
  }

  private codeTemplate(title: string, code: string, expiresInMinutes: number): string {
    return `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">
        <h2>${title}</h2>
        <p>Use the code below to continue. It expires in ${expiresInMinutes} minutes.</p>
        <p style="font-size:32px;letter-spacing:8px;font-weight:bold">${code}</p>
        <p>If you did not request this, you can ignore this email.</p>
      </div>`;
  }
}
