import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { loadEnv } from '../../config/env';
import { MailSender, type MailMessage } from './mail-sender';

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

/** Gửi qua HTTP API vì hosting thường chặn cổng SMTP. */
@Injectable()
export class BrevoMailSender extends MailSender {
  private readonly logger = new Logger(BrevoMailSender.name);

  assertReady(): void {
    const { BREVO_API_KEY, MAIL_FROM, NODE_ENV } = loadEnv();
    if (NODE_ENV === 'production' && !(BREVO_API_KEY && MAIL_FROM))
      throw new ServiceUnavailableException('KeePay chưa bật gửi email. Vui lòng thử lại sau.');
  }

  async send({ to, subject, text }: MailMessage): Promise<void> {
    this.assertReady();
    const { BREVO_API_KEY, MAIL_FROM } = loadEnv();
    if (!BREVO_API_KEY || !MAIL_FROM) {
      // Chỉ tới được đây khi không phải production: in ra để thử tính năng mà không cần tài khoản gửi mail.
      this.logger.log(`[dev] Email gửi ${to}: ${text}`);
      return;
    }
    const res = await fetch(BREVO_URL, {
      method: 'POST',
      headers: { 'api-key': BREVO_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({
        sender: { name: 'KeePay', email: MAIL_FROM },
        to: [{ email: to }],
        subject,
        textContent: text,
      }),
      signal: AbortSignal.timeout(10_000),
    }).catch((e: unknown) => {
      this.fail(e instanceof Error ? e.name : 'unknown');
    });
    if (!res.ok) this.fail(`HTTP ${res.status}`);
  }

  /** Không ghi địa chỉ nhận hay nội dung phản hồi vì có thể chứa email và mã. */
  private fail(reason: string): never {
    this.logger.warn(`Không gửi được email: ${reason}`);
    throw new ServiceUnavailableException('Chưa gửi được email. Vui lòng thử lại sau ít phút.');
  }
}
