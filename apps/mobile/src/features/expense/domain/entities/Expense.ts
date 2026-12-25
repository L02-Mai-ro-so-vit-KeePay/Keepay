import type { SettlementStatus, SplitPaymentStatus, SplitWithStatus } from '@keepay/shared';

export interface ExpenseSettlement {
  id: string;
  fromUserId: string;
  toUserId: string;
  amount: number;
  status: SettlementStatus;
  createdAt: string;
}

/**
 * offset: chưa trả riêng khoản này nhưng người đó không còn nợ trong nhóm.
 * inGroup: còn nợ, nhưng sau bù trừ thì không phải chuyển đủ phần này cho người trả hộ.
 */
export type ExpenseSplit = Omit<SplitWithStatus, 'status'> & {
  status: SplitPaymentStatus | 'offset' | 'inGroup';
};

export interface Expense {
  id: string;
  groupId: string;
  paidById: string;
  description: string;
  amount: number;
  billImageUrl: string | null;
  /** Kèm trạng thái trả của từng người, server đã tính sẵn. */
  splits: ExpenseSplit[];
  progress: { paid: number; total: number };
  settlements: ExpenseSettlement[];
  createdAt: string;
}
