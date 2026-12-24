import type { DebtEdge, SettlementStatus } from '@keepay/shared';

export interface Group {
  id: string;
  name: string;
  createdById: string;
  memberIds: string[];
  /** Có giá trị = đã lưu trữ: chỉ xem, mở lại mới ghi tiếp được. */
  archivedAt: string | null;
}
export interface GroupMember {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}
export interface GroupDetail extends Group {
  members: GroupMember[];
  /** Người đã rời, chỉ để hiện tên trong lịch sử. */
  formerMembers: GroupMember[];
}
export interface PendingSettlement {
  id: string;
  fromUserId: string;
  toUserId: string;
  amount: number;
  expenseId: string | null;
  createdAt: string;
}
export interface Balances {
  net: Record<string, number>;
  debts: DebtEdge[];
  /** Nợ còn phải chuyển sau khi trừ cả lần trả đang chờ: dùng cho mọi nút trả tiền. */
  payable: DebtEdge[];
  /** Lần trả đang chờ người nhận xác nhận (chưa trừ vào net). */
  pending: PendingSettlement[];
}

export type ActivityItem =
  | {
      kind: 'expense';
      id: string;
      createdAt: string;
      paidById: string;
      description: string;
      amount: number;
      billImageUrl: string | null;
    }
  | {
      kind: 'settlement';
      id: string;
      createdAt: string;
      fromUserId: string;
      toUserId: string;
      amount: number;
      status: SettlementStatus;
      expenseId: string | null;
    };
export interface ActivityPage {
  items: ActivityItem[];
  nextCursor: string | null;
}
