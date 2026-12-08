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

export interface NewSettlement {
  fromUserId: string;
  toUserId: string;
  amount: number;
  expenseId: string | null;
  status: SettlementStatus;
  respondedAt: Date | null;
}
