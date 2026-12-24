import type { FriendTargetInput } from '@keepay/shared';
import type { AxiosInstance } from 'axios';
import { rememberPhotos } from '@/shared/avatar/photos';
import type { Friend } from '../domain/entities/Friend';
import type { Candidate, FriendRequests } from '../domain/entities/FriendRequest';
import type { FriendRepository } from '../domain/repositories/FriendRepository';

export class FriendRepositoryImpl implements FriendRepository {
  constructor(private readonly http: AxiosInstance) {}
  async list() {
    const { data } = await this.http.get<Friend[]>('/friends');
    rememberPhotos(data);
    return data;
  }
  async lookup(target: FriendTargetInput) {
    const { data } = await this.http.post<Candidate>('/friends/lookup', target);
    rememberPhotos([data]);
    return data;
  }
  async requests() {
    const { data } = await this.http.get<FriendRequests>('/friends/requests');
    rememberPhotos([...data.incoming, ...data.outgoing]);
    return data;
  }
  sendRequest(target: FriendTargetInput) {
    return this.http.post<Candidate>('/friends/requests', target).then((r) => r.data);
  }
  acceptRequest(userId: string) {
    return this.http.post<Friend>(`/friends/requests/${userId}/accept`).then((r) => r.data);
  }
  async removeRequest(userId: string) {
    await this.http.delete(`/friends/requests/${userId}`);
  }
  async unfriend(userId: string) {
    await this.http.delete(`/friends/${userId}`);
  }
}
