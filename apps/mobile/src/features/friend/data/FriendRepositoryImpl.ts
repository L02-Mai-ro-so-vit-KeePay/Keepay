import type { AxiosInstance } from 'axios';
import { rememberPhotos } from '@/shared/avatar/photos';
import type { Friend } from '../domain/entities/Friend';
import type { FriendRepository } from '../domain/repositories/FriendRepository';

export class FriendRepositoryImpl implements FriendRepository {
  constructor(private readonly http: AxiosInstance) {}
  list() {
    return this.http.get<Friend[]>('/friends').then(({ data }) => {
      rememberPhotos(data);
      return data;
    });
  }
  addByPhone(phone: string) {
    return this.http.post<Friend>('/friends', { phone }).then((r) => r.data);
  }
  acceptInvite(code: string) {
    return this.http.post<Friend>('/friends/invite', { code }).then((r) => r.data);
  }
}
