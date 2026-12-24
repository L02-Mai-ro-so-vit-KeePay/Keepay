export interface FriendDebtGroup {
  groupId: string;
  groupName: string;
  /** Dương = bạn ấy nợ tôi trong nhóm này, âm = tôi nợ bạn ấy. */
  amount: number;
}

export interface FriendDebt {
  friendId: string;
  /** Tổng qua các nhóm, chỉ để hiển thị: mỗi nhóm vẫn phải trả riêng. */
  net: number;
  groups: FriendDebtGroup[];
  /** Có lần chuyển giữa hai người đang chờ xác nhận. */
  pending: boolean;
}
