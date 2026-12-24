import type { AxiosInstance } from 'axios';
import type { ActivityPage, Balances, Group, GroupDetail } from '../domain/entities/Group';
import type { GroupRepository } from '../domain/repositories/GroupRepository';

export class GroupRepositoryImpl implements GroupRepository {
  constructor(private readonly http: AxiosInstance) {}
  list() {
    return this.http.get<Group[]>('/groups').then((r) => r.data);
  }
  get(groupId: string) {
    return this.http.get<GroupDetail>(`/groups/${groupId}`).then((r) => r.data);
  }
  create(input: { name: string; memberIds: string[] }) {
    return this.http.post<Group>('/groups', input).then((r) => r.data);
  }
  addMember(groupId: string, userId: string) {
    return this.http
      .post<GroupDetail>(`/groups/${groupId}/members`, { userId })
      .then((r) => r.data);
  }
  rename(groupId: string, name: string) {
    return this.http.patch<GroupDetail>(`/groups/${groupId}`, { name }).then((r) => r.data);
  }
  async leave(groupId: string) {
    await this.http.delete(`/groups/${groupId}/members/me`);
  }
  activity(groupId: string, cursor: string | null) {
    return this.http
      .get<ActivityPage>(`/groups/${groupId}/activity`, {
        params: { limit: 20, ...(cursor ? { cursor } : {}) },
      })
      .then((r) => r.data);
  }
  balances(groupId: string) {
    return this.http.get<Balances>(`/groups/${groupId}/balances`).then((r) => r.data);
  }
}
