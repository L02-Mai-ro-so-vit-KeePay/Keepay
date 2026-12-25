import type { Expense } from '@/features/expense/domain/entities/Expense';

/** Trùng với tone của StatusBadge; domain không phụ thuộc component. */
type BadgeTone = 'pending' | 'done' | 'rejected' | 'neutral';

export interface ExpenseView {
  /** Thay đổi số dư của tôi do khoản này: dương = được nhận, âm = phải trả, null = không liên quan. */
  myDelta: number | null;
  /** Phần của tôi đã xong hoặc tính trong Công nợ: hiện như thông tin, không như số phải trả. */
  settledShare: number | null;
  badge: { label: string; tone: BadgeTone };
  /** Tỉ lệ người nợ đã trả xong, 0..1, cho thanh tiến độ. */
  ratio: number;
  /** Tôi còn nợ khoản này và chưa báo chuyển -> làm nổi thẻ. */
  needsMyPayment: boolean;
}

/** Cách hiển thị một khoản chi theo góc nhìn của người đang đăng nhập (thẻ trong chi tiết nhóm). */
export function viewExpense(e: Expense, meId: string): ExpenseView {
  const { paid, total } = e.progress;
  const ratio = total === 0 ? 1 : paid / total;
  const mine = e.splits.find((s) => s.userId === meId);

  if (e.paidById === meId) {
    const myShare = mine?.amount ?? 0;
    const done = paid === total;
    return {
      myDelta: e.amount - myShare,
      settledShare: null,
      badge: done
        ? { label: 'Đã xong', tone: 'done' }
        : { label: `${paid}/${total} đã trả`, tone: 'pending' },
      ratio,
      needsMyPayment: false,
    };
  }
  if (!mine || mine.amount === 0) {
    return {
      myDelta: null,
      settledShare: null,
      badge:
        paid === total
          ? { label: 'Đã xong', tone: 'done' }
          : { label: `${paid}/${total} đã trả`, tone: 'neutral' },
      ratio,
      needsMyPayment: false,
    };
  }
  const badge =
    mine.status === 'paid'
      ? ({ label: 'Bạn đã trả', tone: 'done' } as const)
      : mine.status === 'offset'
        ? ({ label: 'Đã bù trừ', tone: 'done' } as const)
        : mine.status === 'inGroup'
          ? ({ label: 'Trong công nợ', tone: 'neutral' } as const)
          : mine.status === 'pending'
            ? ({ label: 'Chờ xác nhận', tone: 'pending' } as const)
            : ({ label: 'Bạn chưa trả', tone: 'rejected' } as const);
  const settled = ['paid', 'offset', 'inGroup'].includes(mine.status);
  return {
    myDelta: settled ? null : -mine.amount,
    settledShare: settled ? mine.amount : null,
    badge,
    ratio,
    needsMyPayment: mine.status === 'unpaid',
  };
}
