export interface GroupSummary {
  id: string;
  name: string;
  /** Nhóm đã lưu trữ luôn huề, nên không ảnh hưởng tổng nhận/trả. */
  archived: boolean;
  memberCount: number;
  expenseCount: number;
  /** Dương = bạn được nhận, âm = bạn cần trả trong nhóm này. */
  net: number;
  /** Như `net` nhưng đã trừ cả lần chuyển đang chờ: số còn phải làm gì đó. */
  open: number;
  lastActivityAt: string | null;
}

export interface ConfirmAction {
  groupId: string;
  groupName: string;
  settlementId: string;
  fromUserId: string;
  fromName: string;
  amount: number;
  expenseId: string | null;
  createdAt: string;
}

export interface PayAction {
  groupId: string;
  groupName: string;
  toUserId: string;
  toName: string;
  amount: number;
  /** KeePay vừa nhắc khoản này; server thôi trả về khi đã báo chuyển hoặc sau 7 ngày. */
  remindedAt: string | null;
}

export interface Summary {
  /** Hai số này đã trừ các lần chuyển đang chờ, để không ai chuyển thêm lần nữa. */
  toReceive: number;
  toPay: number;
  pendingOut: number;
  pendingIn: number;
  unreadNotifications: number;
  groups: GroupSummary[];
  /** Những người có trong `actions`. */
  people: { id: string; displayName: string; avatarUrl: string | null }[];
  actions: { toConfirm: ConfirmAction[]; toPay: PayAction[] };
}
