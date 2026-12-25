import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { BadRequestException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { loadEnv } from '../../config/env';
import { codeMail, type CodeMail } from '../mail/code-mail';
import { MailSender } from '../mail/mail-sender';
import {
  EmailCodesRepository,
  type EmailCodePurpose,
  type EmailCodeRecord,
} from './email-codes.repository';

export const CODE_TTL_MS = 10 * 60_000;
export const MAX_CODE_ATTEMPTS = 5;
const RESEND_AFTER_MS = 60_000;
/** Mỗi mã mới cho thêm 5 lượt đoán, nên phải giới hạn cả số mã gửi trong một giờ. */
const SEND_WINDOW_MS = 60 * 60_000;
export const MAX_SENDS_PER_WINDOW = 5;

const mailOf: Record<EmailCodePurpose, CodeMail> = {
  VERIFY_EMAIL: {
    subject: 'Mã xác nhận email KeePay',
    title: 'Xác nhận email của bạn',
    lead: 'Nhập mã dưới đây trong app KeePay để thêm email vào tài khoản.',
    reason: 'Bạn nhận được thư này vì địa chỉ email này vừa được nhập vào KeePay.',
  },
  RESET_PASSWORD: {
    subject: 'Mã đặt lại mật khẩu KeePay',
    title: 'Đặt lại mật khẩu',
    lead: 'Nhập mã dưới đây trong app KeePay để đặt mật khẩu mới.',
    reason: 'Bạn nhận được thư này vì có yêu cầu đặt lại mật khẩu cho tài khoản KeePay của bạn.',
  },
};

@Injectable()
export class EmailCodesService {
  constructor(
    private readonly codes: EmailCodesRepository,
    private readonly mail: MailSender,
  ) {}

  assertReady(): void {
    this.mail.assertReady();
  }

  async send(userId: string, purpose: EmailCodePurpose, email: string): Promise<void> {
    const now = Date.now();
    const last = await this.codes.find(userId, purpose);
    if (last && now - last.lastSentAt.getTime() < RESEND_AFTER_MS)
      throw new HttpException(
        'Mã vừa được gửi. Đợi 1 phút rồi thử lại.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    const sameWindow = last && now - last.windowStartedAt.getTime() < SEND_WINDOW_MS;
    if (sameWindow && last.sentInWindow >= MAX_SENDS_PER_WINDOW)
      throw new HttpException(
        'Bạn đã xin mã quá nhiều lần. Vui lòng thử lại sau 1 giờ.',
        HttpStatus.TOO_MANY_REQUESTS,
      );

    const code = String(randomInt(1_000_000)).padStart(6, '0');
    await this.codes.save({
      userId,
      purpose,
      email,
      codeHash: this.hash(userId, purpose, code),
      expiresAt: new Date(now + CODE_TTL_MS),
      attempts: 0,
      lastSentAt: new Date(now),
      windowStartedAt: sameWindow ? last.windowStartedAt : new Date(now),
      sentInWindow: sameWindow ? last.sentInWindow + 1 : 1,
    });
    await this.mail.send({ to: email, ...codeMail(mailOf[purpose], code) });
  }

  /** Kiểm tra và dùng luôn mã; trả về email đã nhận mã. */
  async use(userId: string, purpose: EmailCodePurpose, code: string): Promise<string> {
    const record = await this.codes.takeAttempt(userId, purpose, MAX_CODE_ATTEMPTS, new Date());
    if (!record || !this.matches(record, code) || !(await this.codes.consume(record)))
      throw this.invalid();
    return record.email;
  }

  invalid(): BadRequestException {
    return new BadRequestException('Mã không đúng hoặc đã hết hạn');
  }

  private matches(record: EmailCodeRecord, code: string): boolean {
    const expected = Buffer.from(record.codeHash, 'hex');
    return timingSafeEqual(
      expected,
      Buffer.from(this.hash(record.userId, record.purpose, code), 'hex'),
    );
  }

  /** Mã chỉ có 6 số nên phải băm kèm khoá bí mật; băm thường thì lộ DB là dò ra ngay. */
  private hash(userId: string, purpose: EmailCodePurpose, code: string): string {
    return createHmac('sha256', loadEnv().JWT_SECRET)
      .update(`${purpose}:${userId}:${code}`)
      .digest('hex');
  }
}
