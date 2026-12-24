import { toPublicUser, type PublicUser, type UserRecord } from '../users/users.types';

/** Bạn bè thấy số điện thoại của nhau; người mới chỉ gửi lời mời thì chưa. */
export type FriendRecord = PublicUser & { phone: string };
export const toFriend = (user: UserRecord): FriendRecord => ({
  ...toPublicUser(user),
  phone: user.phone,
});

export const FRIEND_RELATIONS = ['self', 'none', 'friend', 'outgoing', 'incoming'] as const;
/** Quan hệ nhìn từ phía người đang hỏi: `outgoing` là tôi đã mời, `incoming` là họ đã mời tôi. */
export type FriendRelation = (typeof FRIEND_RELATIONS)[number];

/** `sent` là vừa gửi lời mời mới, `accepted` là hai người đã mời nhau nên thành bạn luôn. */
export type RequestOutcome = 'sent' | 'accepted' | 'already-sent' | 'already-friends' | 'gone';
