import type { PublicUser } from '../users/users.types';
import type { FriendRecord, FriendRelation, RequestOutcome } from './friends.types';

export abstract class FriendsRepository {
  abstract list(userId: string): Promise<FriendRecord[]>;
  /** Id những người trong `candidateIds` đang là bạn của `userId` (một truy vấn, không lặp). */
  abstract filterFriendIds(userId: string, candidateIds: string[]): Promise<string[]>;
  abstract relation(userId: string, otherId: string): Promise<FriendRelation>;
  /** Lời mời đang chờ, mới nhất trước. */
  abstract requests(userId: string): Promise<{ incoming: PublicUser[]; outgoing: PublicUser[] }>;
  /** Gửi lời mời; người kia đã mời trước thì kết bạn luôn. Hai bên gửi cùng lúc vẫn chỉ ra một kết quả. */
  abstract request(fromUserId: string, toUserId: string): Promise<RequestOutcome>;
  /** Trả về false khi lời mời không còn (đã thu hồi hoặc đã xử lý). */
  abstract accept(userId: string, fromUserId: string): Promise<boolean>;
  /** Xoá lời mời giữa hai người, bất kể ai gửi. */
  abstract removeRequest(userId: string, otherId: string): Promise<void>;
  abstract unfriend(userId: string, friendId: string): Promise<void>;
}
