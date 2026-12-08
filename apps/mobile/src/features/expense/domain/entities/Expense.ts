import type { SettlementStatus, SplitWithStatus } from '@keepay/shared';

export interface ExpenseSettlement {
  id: string;
  fromUserId: string;
  toUserId: string;
  amount: number;
  status: SettlementStatus;
  createdAt: string;
}

export interface Expense {
  id: string;
  groupId: string;
  paidById: string;
  description: string;
  amount: number;
  billImageUrl: string | null;
  /** Kèm trạng thái trả của từng người, server đã tính sẵn. */
  splits: SplitWithStatus[];
  progress: { paid: number; total: number };
  settlements: ExpenseSettlement[];
  createdAt: string;
}
