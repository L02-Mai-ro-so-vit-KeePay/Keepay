import type { Balances } from '@/features/group/domain/entities/Group';
import type { Expense, ExpenseSplit } from './entities/Expense';

/** Số tiền một người còn phải chuyển trong nhóm, đã trừ các lần trả đang chờ xác nhận. */
export function owedInGroup(b: Balances, userId: string): number {
  return b.payable.filter((d) => d.fromUserId === userId).reduce((sum, d) => sum + d.amount, 0);
}

/** Số tiền Công nợ bảo `from` chuyển cho `to`. */
export function owedTo(b: Balances, from: string, to: string): number {
  return b.payable.find((d) => d.fromUserId === from && d.toUserId === to)?.amount ?? 0;
}

/**
 * Lần trả chung công nợ nhóm không gắn với khoản chi nào, nên server vẫn báo "chưa trả".
 * Đối chiếu số dư nhóm để không mời trả lại: hết nợ -> offset, chỉ còn chờ xác nhận -> pending,
 * Công nợ không bảo chuyển đủ phần này cho người trả hộ -> inGroup.
 */
export function applyGroupOffset(e: Expense, b: Balances): Expense {
  let offset = 0;
  const splits = e.splits.map((s): ExpenseSplit => {
    if (s.status !== 'unpaid') return s;
    if (owedInGroup(b, s.userId) > 0)
      return owedTo(b, s.userId, e.paidById) >= s.amount - s.paidAmount
        ? s
        : { ...s, status: 'inGroup' };
    if ((b.net[s.userId] ?? 0) < 0) return { ...s, status: 'pending' };
    offset += 1;
    return { ...s, status: 'offset' };
  });
  return { ...e, splits, progress: { ...e.progress, paid: e.progress.paid + offset } };
}
