import type { Expense } from '@/features/expense/domain/entities/Expense';
import type { Balances } from '@/features/group/domain/entities/Group';

export interface Receipt {
  /** Đã nhận đủ phần của người đó trong khoản chi, hoặc cả nhóm nếu lần trả không gắn khoản nào. */
  full: boolean;
  /** Người đó còn nợ bao nhiêu trong cả nhóm. */
  stillOwes: number;
  /** Không còn ai nợ ai và không còn lần trả nào đang chờ. */
  groupSettled: boolean;
}

/** Tình trạng sau khi người nhận vừa xác nhận một lần trả. */
export function receiptOf(
  fromUserId: string,
  balances: Pick<Balances, 'net' | 'debts' | 'pending'>,
  expense: Pick<Expense, 'splits'> | null,
): Receipt {
  const stillOwes = Math.max(0, -(balances.net[fromUserId] ?? 0));
  const split = expense?.splits.find((s) => s.userId === fromUserId);
  return {
    full: split ? split.paidAmount >= split.amount : stillOwes === 0,
    stillOwes,
    groupSettled: balances.debts.length === 0 && balances.pending.length === 0,
  };
}
