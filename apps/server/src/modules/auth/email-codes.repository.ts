export type EmailCodePurpose = 'VERIFY_EMAIL' | 'RESET_PASSWORD';

export interface EmailCodeRecord {
  userId: string;
  purpose: EmailCodePurpose;
  /** Địa chỉ đã nhận mã này. */
  email: string;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  lastSentAt: Date;
  windowStartedAt: Date;
  sentInWindow: number;
}

/** Mỗi người chỉ có một mã còn hiệu lực cho mỗi mục đích; gửi mã mới là bỏ mã cũ. */
export abstract class EmailCodesRepository {
  abstract find(userId: string, purpose: EmailCodePurpose): Promise<EmailCodeRecord | null>;
  abstract save(record: EmailCodeRecord): Promise<void>;
  /**
   * Trừ một lượt thử rồi trả về mã, hoặc null nếu đã hết hạn hay hết lượt. Phải trừ trước khi so mã
   * trong một câu lệnh, để nhiều request cùng lúc không thử quá giới hạn.
   */
  abstract takeAttempt(
    userId: string,
    purpose: EmailCodePurpose,
    maxAttempts: number,
    now: Date,
  ): Promise<EmailCodeRecord | null>;
  /** true nếu chính lần gọi này dùng mã; mã chỉ dùng được một lần. */
  abstract consume(record: EmailCodeRecord): Promise<boolean>;
}
