import type { FriendRecord } from './friends.types';

export abstract class FriendsRepository {
  abstract list(userId: string): Promise<FriendRecord[]>;
  /** Id những người trong `candidateIds` đang là bạn của `userId` (một truy vấn, không lặp). */
  abstract filterFriendIds(userId: string, candidateIds: string[]): Promise<string[]>;
  /** Tạo quan hệ hai chiều; gọi lại khi đã là bạn thì không đổi gì. */
  abstract addPair(userId: string, friendId: string): Promise<void>;
}
