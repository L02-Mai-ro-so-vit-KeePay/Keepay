/** Ảnh gửi kèm trong thư; HTML gọi bằng `cid:<id>`. */
export interface MailImage {
  id: string;
  filename: string;
  contentType: string;
  base64: string;
}

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
  images?: MailImage[];
}

/** Nơi gửi email; tách ra để test không gửi thật và đổi dịch vụ không đụng nghiệp vụ. */
export abstract class MailSender {
  /** Ném lỗi 503 nếu server chưa cấu hình dịch vụ gửi email. */
  abstract assertReady(): void;
  abstract send(message: MailMessage): Promise<void>;
}
