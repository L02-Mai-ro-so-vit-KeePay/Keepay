import type { PageCursor } from '../../common/paging/cursor';

export interface NotificationRecord {
  id: string;
  title: string;
  body: string;
  /** Cho app biết mở màn nào, giống `data` của push. */
  data: Record<string, string>;
  readAt: Date | null;
  createdAt: Date;
}
export type NewNotification = Pick<NotificationRecord, 'title' | 'body' | 'data'> & {
  userId: string;
};

export abstract class NotificationsRepository {
  abstract createMany(items: NewNotification[]): Promise<void>;
  abstract page(
    userId: string,
    before: PageCursor | null,
    take: number,
  ): Promise<NotificationRecord[]>;
  abstract countUnread(userId: string): Promise<number>;
  /** Chỉ đánh dấu những thông báo có tới thời điểm `until`, để tin vừa tới không bị coi là đã xem. */
  abstract markRead(userId: string, until: Date): Promise<void>;
}
