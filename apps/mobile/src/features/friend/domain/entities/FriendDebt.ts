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
  /** Tôi đã báo chuyển cho bạn ấy, chờ bạn ấy xác nhận. */
  pendingOut: number;
  /** Bạn ấy báo đã chuyển cho tôi, chờ tôi xác nhận. */
  pendingIn: number;
}
