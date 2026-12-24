import { BANK_BINS } from '@keepay/shared';
import type { Expense, ExpenseSettlement } from './entities/Expense';

export type ExpenseRole =
  | { kind: 'payer'; toConfirm: ExpenseSettlement[] }
  /** remaining: phần còn phải báo chuyển (đã trừ khoản đã xác nhận và đang chờ). */
  | { kind: 'debtor'; share: number; remaining: number; pending: number }
  | { kind: 'viewer' };

/**
 * Góc nhìn của người đang đăng nhập với một khoản chi: quyết định màn chi tiết hiện gì.
 * `owed`: số tôi còn phải chuyển trong cả nhóm; không mời trả quá số này.
 */
export function roleIn(e: Expense, meId: string, owed: number): ExpenseRole {
  if (e.paidById === meId)
    return {
      kind: 'payer',
      toConfirm: e.settlements.filter((s) => s.toUserId === meId && s.status === 'PENDING'),
    };
  const mine = e.splits.find((s) => s.userId === meId);
  if (!mine || mine.amount === 0) return { kind: 'viewer' };
  const sent = (status: ExpenseSettlement['status']) =>
    e.settlements
      .filter((s) => s.fromUserId === meId && s.toUserId === e.paidById && s.status === status)
      .reduce((sum, s) => sum + s.amount, 0);
  const pending = sent('PENDING');
  return {
    kind: 'debtor',
    share: mine.amount,
    pending,
    remaining: Math.max(0, Math.min(owed, mine.amount - sent('CONFIRMED') - pending)),
  };
}

export function bankNameOf(bin: string): string {
  return Object.values(BANK_BINS).find((b) => b.bin === bin)?.name ?? `Ngân hàng ${bin}`;
}
