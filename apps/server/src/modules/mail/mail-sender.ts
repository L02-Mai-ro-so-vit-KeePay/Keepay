export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

/** Nơi gửi email; tách ra để test không gửi thật và đổi dịch vụ không đụng nghiệp vụ. */
export abstract class MailSender {
  /** Ném lỗi 503 nếu server chưa cấu hình dịch vụ gửi email. */
  abstract assertReady(): void;
  abstract send(message: MailMessage): Promise<void>;
}
