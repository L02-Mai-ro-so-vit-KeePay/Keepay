import type { SettlementStatus } from '@keepay/shared';

export interface SettlementRecord {
  id: string;
  groupId: string;
  fromUserId: string;
  toUserId: string;
  amount: number;
  status: SettlementStatus;
  expenseId: string | null;
  respondedAt: Date | null;
  createdAt: Date;
}

/** Khoản chi và lần trả của một nhóm, đọc cùng lúc để kiểm tra trước khi ghi. */
export interface GroupLedger {
  /** Thành viên hiện tại. */
  memberIds: string[];
  expenses: {
    id: string;
    paidById: string;
    amount: number;
    splits: { userId: string; amount: number }[];
  }[];
  settlements: SettlementRecord[];
}

export interface NewSettlement {
  fromUserId: string;
  toUserId: string;
  amount: number;
  expenseId: string | null;
  status: SettlementStatus;
  respondedAt: Date | null;
}
