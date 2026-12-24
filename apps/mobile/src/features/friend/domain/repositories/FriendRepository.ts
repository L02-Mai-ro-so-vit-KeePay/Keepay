import type { FriendTargetInput } from '@keepay/shared';
import type { Friend } from '../entities/Friend';
import type { Candidate, FriendRequests } from '../entities/FriendRequest';

export interface FriendRepository {
  list(): Promise<Friend[]>;
  /** Chỉ xem là ai, chưa gửi lời mời. */
  lookup(target: FriendTargetInput): Promise<Candidate>;
  requests(): Promise<FriendRequests>;
  sendRequest(target: FriendTargetInput): Promise<Candidate>;
  acceptRequest(userId: string): Promise<Friend>;
  /** Từ chối lời mời nhận được hoặc thu hồi lời mời đã gửi. */
  removeRequest(userId: string): Promise<void>;
  unfriend(userId: string): Promise<void>;
}
