import type { SettlementStatus } from '@keepay/shared';

export interface Settlement {
  id: string;
  groupId: string;
  fromUserId: string;
  toUserId: string;
  amount: number;
  status: SettlementStatus;
  expenseId: string | null;
  createdAt: string;
}
