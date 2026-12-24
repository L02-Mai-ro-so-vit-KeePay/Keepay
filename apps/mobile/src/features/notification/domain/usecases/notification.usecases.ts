import type { NotificationPage } from '../entities/AppNotification';
import type { NotificationRepository } from '../repositories/NotificationRepository';

/**
 * Mở trang đầu là coi như đã xem hết. Kết quả trả về vẫn giữ `readAt` cũ để màn hình
 * làm nổi những thông báo mới.
 */
export class OpenNotificationsUseCase {
  constructor(private readonly repo: NotificationRepository) {}
  async execute(cursor: string | null): Promise<NotificationPage> {
    const page = await this.repo.page(cursor);
    const newest = page.items[0];
    if (!cursor && newest) {
      // Không đánh dấu được thì chấm đỏ còn lại tới lần mở sau, không đáng chặn việc xem danh sách.
      await this.repo.markRead(newest.createdAt).catch(() => undefined);
    }
    return page;
  }
}

/** Số trên chuông: quá 9 thì ghi "9+" cho vừa ô. */
export const badgeText = (count: number): string => (count > 9 ? '9+' : String(count));
