import type { AxiosInstance } from 'axios';
import { setUnread } from '@/features/notification/domain/unread';
import { rememberPhotos } from '@/shared/avatar/photos';
import type { Summary } from '../domain/entities/Summary';
import type { SummaryRepository } from '../domain/repositories/SummaryRepository';

export class SummaryRepositoryImpl implements SummaryRepository {
  constructor(private readonly http: AxiosInstance) {}
  get() {
    return this.http.get<Summary>('/users/me/summary').then(({ data }) => {
      rememberPhotos(data.people);
      setUnread(data.unreadNotifications);
      return data;
    });
  }
}
