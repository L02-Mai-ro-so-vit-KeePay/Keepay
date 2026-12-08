import type { Friend } from '../entities/Friend';

export interface FriendRepository {
  list(): Promise<Friend[]>;
  addByPhone(phone: string): Promise<Friend>;
  acceptInvite(code: string): Promise<Friend>;
}
