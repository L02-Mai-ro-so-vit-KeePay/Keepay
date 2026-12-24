import type { AxiosInstance } from 'axios';
import type { NotificationPage } from '../domain/entities/AppNotification';
import { setUnread } from '../domain/unread';
import type { NotificationRepository } from '../domain/repositories/NotificationRepository';

export class NotificationRepositoryImpl implements NotificationRepository {
  constructor(private readonly http: AxiosInstance) {}
  page(cursor: string | null) {
    return this.http
      .get<NotificationPage>('/users/me/notifications', {
        params: { limit: 20, ...(cursor ? { cursor } : {}) },
      })
      .then((r) => r.data);
  }
  async markRead(until: string) {
    await this.http.post('/users/me/notifications/read', { until });
    setUnread(0);
  }
}
