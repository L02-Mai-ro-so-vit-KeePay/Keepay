import type { Expense } from './entities/Expense';

/** Người trả hộ đã nhận lại bao nhiêu trên tổng phần của người khác (chỉ tính đã xác nhận). */
export function collectedOf(e: Expense): {
  received: number;
  /** Phần đã xong nhờ bù trừ trong công nợ nhóm, không phải tiền trả riêng cho khoản này. */
  offset: number;
  expected: number;
  ownShare: number;
} {
  const others = e.splits.filter((s) => s.userId !== e.paidById);
  return {
    // Chuyển dư không được tính quá phần phải trả, để tiến độ không vượt 100%.
    received: others.reduce((sum, s) => sum + Math.min(s.paidAmount, s.amount), 0),
    offset: others
      .filter((s) => s.status === 'offset')
      .reduce((sum, s) => sum + Math.max(0, s.amount - s.paidAmount), 0),
    expected: others.reduce((sum, s) => sum + s.amount, 0),
    ownShare: e.splits.find((s) => s.userId === e.paidById)?.amount ?? 0,
  };
}

/** Những người có phần phải trả lại cho người trả hộ. */
export function debtorsOf(e: Expense) {
  return e.splits.filter((s) => s.userId !== e.paidById && s.amount > 0);
}

/** Câu báo đã chia; số người phải khớp số dòng "Chờ trả", kể cả khi chính tôi cũng nợ người trả hộ. */
export function splitSummary(e: Expense, meId: string): string {
  const debtors = debtorsOf(e);
  if (debtors.length === 0) return 'Đã ghi khoản chi.';
  const unit = debtors.some((s) => s.userId === meId) ? 'người' : 'bạn';
  return `Đã chia cho ${debtors.length} ${unit}.`;
}

/** Chia đều có thể lệch 1đ giữa các phần do làm tròn. */
export function isEvenSplit(e: Expense): boolean {
  const amounts = e.splits.map((s) => s.amount);
  return Math.max(...amounts) - Math.min(...amounts) <= 1;
}
