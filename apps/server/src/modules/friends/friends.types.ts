/** Thông tin bạn bè trả cho client: không bao giờ kèm passwordHash. */
export interface FriendRecord {
  id: string;
  displayName: string;
  phone: string;
  avatarUrl: string | null;
}
