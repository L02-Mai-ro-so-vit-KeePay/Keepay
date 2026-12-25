export interface PushMessage {
  to: string;
  title: string;
  body: string;
  /** Dữ liệu app dùng để mở đúng màn hình khi người dùng chạm vào thông báo. */
  data?: Record<string, string>;
  /** Kênh thông báo Android do app tạo; kênh lạ thì máy dùng kênh mặc định. */
  channelId?: string;
  priority?: 'high';
}

/** Gửi push qua dịch vụ bên ngoài; test thay bằng bản giả ghi lại tin nhắn. */
export abstract class PushSender {
  /** Trả về các token thiết bị đã gỡ app/thu hồi quyền, để xoá khỏi DB. */
  abstract send(messages: PushMessage[]): Promise<{ invalidTokens: string[] }>;
}
