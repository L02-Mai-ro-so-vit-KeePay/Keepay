export const SETTLEMENT_STATUSES = ['PENDING', 'CONFIRMED', 'REJECTED'] as const;
export type SettlementStatus = (typeof SETTLEMENT_STATUSES)[number];

/** payer: người trả hộ; paid: đã được xác nhận đủ; pending: đã báo chuyển, chờ xác nhận; unpaid: chưa trả. */
export type SplitPaymentStatus = 'payer' | 'paid' | 'pending' | 'unpaid';

export interface SettlementLike {
  fromUserId: string;
  toUserId: string;
  amount: number;
  status: SettlementStatus;
}

/** Khoản chi đã có tiền trả (đang chờ hoặc đã xác nhận) thì không được sửa hay xoá nữa. */
export function isExpenseLocked(settlements: { status: SettlementStatus }[]): boolean {
  return settlements.some((s) => s.status !== 'REJECTED');
}

export interface SplitWithStatus {
  userId: string;
  amount: number;
  /** Số tiền đã được người trả hộ xác nhận nhận được cho phần này. */
  paidAmount: number;
  status: SplitPaymentStatus;
}

/**
 * Trạng thái trả tiền của từng người trong MỘT khoản chi, dựa trên các settlement gắn với khoản đó.
 * `progress` đếm số người nợ đã trả đủ ("2/3 đã trả"); người trả hộ và phần 0đ không tính.
 */
export function computeSplitStatuses(
  expense: { paidById: string; splits: { userId: string; amount: number }[] },
  settlements: SettlementLike[],
): { splits: SplitWithStatus[]; progress: { paid: number; total: number } } {
  let paid = 0;
  let total = 0;
  const splits = expense.splits.map((s): SplitWithStatus => {
    if (s.userId === expense.paidById || s.amount === 0) {
      return { ...s, paidAmount: s.amount, status: 'payer' };
    }
    total += 1;
    const mine = settlements.filter(
      (x) => x.fromUserId === s.userId && x.toUserId === expense.paidById,
    );
    const sum = (status: SettlementStatus) =>
      mine.filter((x) => x.status === status).reduce((acc, x) => acc + x.amount, 0);
    const confirmed = sum('CONFIRMED');
    if (confirmed >= s.amount) {
      paid += 1;
      return { ...s, paidAmount: confirmed, status: 'paid' };
    }
    return { ...s, paidAmount: confirmed, status: sum('PENDING') > 0 ? 'pending' : 'unpaid' };
  });
  return { splits, progress: { paid, total } };
}
