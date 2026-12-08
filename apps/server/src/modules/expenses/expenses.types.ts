import type { SettlementStatus } from '@keepay/shared';

/** Lần trả gắn với khoản chi, đủ để tính "2/3 đã trả" và để người nhận xác nhận. */
export interface ExpenseSettlementRecord {
  id: string;
  fromUserId: string;
  toUserId: string;
  amount: number;
  status: SettlementStatus;
  createdAt: Date;
}

export interface ExpenseRecord {
  id: string;
  groupId: string;
  paidById: string;
  description: string;
  amount: number;
  billImageUrl: string | null;
  splits: { userId: string; amount: number }[];
  settlements: ExpenseSettlementRecord[];
  createdAt: Date;
}
