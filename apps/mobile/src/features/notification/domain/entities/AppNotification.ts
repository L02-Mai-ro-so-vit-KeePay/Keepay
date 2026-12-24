export interface AppNotification {
  id: string;
  title: string;
  body: string;
  /** Giống `data` của push, dùng để mở đúng màn. */
  data: Record<string, string>;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationPage {
  items: AppNotification[];
  nextCursor: string | null;
}
