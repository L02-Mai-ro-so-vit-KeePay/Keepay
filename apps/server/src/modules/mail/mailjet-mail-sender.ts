import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { loadEnv } from '../../config/env';
import { MailSender, type MailMessage } from './mail-sender';

const MAILJET_URL = 'https://api.mailjet.com/v3.1/send';

interface MailjetResponse {
  ErrorCode?: string;
  Messages?: { Status?: string; Errors?: { ErrorCode?: string }[] }[];
}

/** Gửi qua HTTP API vì Railway chặn cổng SMTP ở các gói dưới Pro. */
@Injectable()
export class MailjetMailSender extends MailSender {
  private readonly logger = new Logger(MailjetMailSender.name);

  assertReady(): void {
    if (loadEnv().NODE_ENV === 'production' && !this.config())
      throw new ServiceUnavailableException('KeePay chưa bật gửi email. Vui lòng thử lại sau.');
  }

  async send({ to, subject, text, html, images }: MailMessage): Promise<void> {
    this.assertReady();
    const config = this.config();
    if (!config) {
      // Chỉ tới được đây khi không phải production: in ra để thử tính năng mà không cần tài khoản gửi mail.
      this.logger.log(`[dev] Email gửi ${to}: ${text}`);
      return;
    }
    const res = await fetch(MAILJET_URL, {
      method: 'POST',
      headers: { authorization: `Basic ${config.auth}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        Messages: [
          {
            From: { Email: config.from, Name: 'KeePay' },
            To: [{ Email: to }],
            Subject: subject,
            TextPart: text,
            HTMLPart: html,
            InlinedAttachments: images?.map((i) => ({
              ContentID: i.id,
              Filename: i.filename,
              ContentType: i.contentType,
              Base64Content: i.base64,
            })),
          },
        ],
      }),
      signal: AbortSignal.timeout(10_000),
    }).catch((e: unknown) => {
      this.fail(e instanceof Error ? e.name : 'unknown');
    });
    const body = (await res.json().catch(() => null)) as MailjetResponse | null;
    const message = body?.Messages?.[0];
    if (res.ok && message?.Status === 'success') return;
    const code = message?.Errors?.[0]?.ErrorCode ?? body?.ErrorCode;
    this.fail(`HTTP ${res.status}${code ? ` ${code}` : ''}`);
  }

  private config(): { auth: string; from: string } | null {
    const { MAILJET_API_KEY, MAILJET_SECRET_KEY, MAIL_FROM } = loadEnv();
    if (!MAILJET_API_KEY || !MAILJET_SECRET_KEY || !MAIL_FROM) return null;
    const auth = Buffer.from(`${MAILJET_API_KEY}:${MAILJET_SECRET_KEY}`).toString('base64');
    return { auth, from: MAIL_FROM };
  }

  /** Chỉ ghi mã lỗi: phần còn lại của phản hồi có thể chứa địa chỉ người nhận. */
  private fail(reason: string): never {
    this.logger.warn(`Không gửi được email: ${reason}`);
    throw new ServiceUnavailableException('Chưa gửi được email. Vui lòng thử lại sau ít phút.');
  }
}
