import type { ActivityPage, Balances, Group, GroupDetail } from '../entities/Group';

export interface GroupRepository {
  list(): Promise<Group[]>;
  get(groupId: string): Promise<GroupDetail>;
  create(input: { name: string; memberIds: string[] }): Promise<Group>;
  addMember(groupId: string, userId: string): Promise<GroupDetail>;
  balances(groupId: string): Promise<Balances>;
  activity(groupId: string, cursor: string | null): Promise<ActivityPage>;
}
