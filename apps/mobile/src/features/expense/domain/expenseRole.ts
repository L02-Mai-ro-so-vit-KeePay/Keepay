import type { Expense, ExpenseSettlement } from './entities/Expense';

export type ExpenseRole =
  | { kind: 'payer'; toConfirm: ExpenseSettlement[] }
  /**
   * remaining: phần còn phải báo chuyển (đã trừ khoản đã xác nhận và đang chờ).
   * waiting: các lần tôi báo chuyển còn chờ xác nhận, tôi huỷ được.
   */
  | {
      kind: 'debtor';
      share: number;
      remaining: number;
      pending: number;
      waiting: ExpenseSettlement[];
    }
  | { kind: 'viewer' };

/**
 * Góc nhìn của người đang đăng nhập với một khoản chi: quyết định màn chi tiết hiện gì.
 * `owed`: số Công nợ bảo tôi chuyển cho người trả hộ. Không đủ cho phần này thì không mời trả ở đây,
 * vì tiền sẽ đi lòng vòng so với kết quả bù trừ.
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
    e.settlements.filter(
      (s) => s.fromUserId === meId && s.toUserId === e.paidById && s.status === status,
    );
  const total = (list: ExpenseSettlement[]) => list.reduce((sum, s) => sum + s.amount, 0);
  const waiting = sent('PENDING');
  const pending = total(waiting);
  const left = Math.max(0, mine.amount - total(sent('CONFIRMED')) - pending);
  return {
    kind: 'debtor',
    share: mine.amount,
    pending,
    waiting,
    remaining: owed >= left ? left : 0,
  };
}
