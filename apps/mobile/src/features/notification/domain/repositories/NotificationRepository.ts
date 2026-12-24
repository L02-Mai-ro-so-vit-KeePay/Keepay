import type { NotificationPage } from '../entities/AppNotification';

export interface NotificationRepository {
  page(cursor: string | null): Promise<NotificationPage>;
  /** Đánh dấu đã xem mọi thông báo có tới thời điểm `until`. */
  markRead(until: string): Promise<void>;
}
