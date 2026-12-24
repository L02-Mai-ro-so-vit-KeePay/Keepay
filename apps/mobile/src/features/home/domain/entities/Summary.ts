export interface GroupSummary {
  id: string;
  name: string;
  /** Nhóm đã lưu trữ luôn huề, nên không ảnh hưởng tổng nhận/trả. */
  archived: boolean;
  memberCount: number;
  expenseCount: number;
  /** Dương = bạn được nhận, âm = bạn cần trả trong nhóm này. */
  net: number;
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
}

export interface Summary {
  toReceive: number;
  toPay: number;
  unreadNotifications: number;
  groups: GroupSummary[];
  /** Những người có trong `actions`. */
  people: { id: string; displayName: string; avatarUrl: string | null }[];
  actions: { toConfirm: ConfirmAction[]; toPay: PayAction[] };
}
