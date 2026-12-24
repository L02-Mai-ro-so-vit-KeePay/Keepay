import { describe, expect, it } from 'vitest';
import { computeSplitStatuses, isExpenseLocked, type SettlementLike } from './split-status';

const expense = {
  paidById: 'a',
  splits: [
    { userId: 'a', amount: 30000 },
    { userId: 'b', amount: 30000 },
    { userId: 'c', amount: 30000 },
    { userId: 'd', amount: 0 },
  ],
};
const s = (from: string, amount: number, status: SettlementLike['status']): SettlementLike => ({
  fromUserId: from,
  toUserId: 'a',
  amount,
  status,
});

describe('computeSplitStatuses', () => {
  it('chưa ai trả: 0/2, người trả hộ và phần 0đ không tính', () => {
    const r = computeSplitStatuses(expense, []);
    expect(r.progress).toEqual({ paid: 0, total: 2 });
    expect(r.splits.map((x) => x.status)).toEqual(['payer', 'unpaid', 'unpaid', 'payer']);
  });
  it('đã xác nhận đủ -> paid; chỉ báo chuyển -> pending; bị từ chối -> unpaid', () => {
    const r = computeSplitStatuses(expense, [
      s('b', 30000, 'CONFIRMED'),
      s('c', 30000, 'REJECTED'),
    ]);
    expect(r.progress).toEqual({ paid: 1, total: 2 });
    expect(r.splits[2]!.status).toBe('unpaid');
    const r2 = computeSplitStatuses(expense, [s('c', 30000, 'PENDING')]);
    expect(r2.splits[2]!.status).toBe('pending');
  });
  it('trả nhiều lần cộng dồn; trả một phần vẫn là chưa đủ', () => {
    const partial = computeSplitStatuses(expense, [s('b', 10000, 'CONFIRMED')]);
    expect(partial.splits[1]).toMatchObject({ status: 'unpaid', paidAmount: 10000 });
    const full = computeSplitStatuses(expense, [
      s('b', 10000, 'CONFIRMED'),
      s('b', 20000, 'CONFIRMED'),
    ]);
    expect(full.splits[1]).toMatchObject({ status: 'paid', paidAmount: 30000 });
  });
});

describe('isExpenseLocked', () => {
  it('khoá khi có lần trả đang chờ hoặc đã xác nhận; bị từ chối thì không', () => {
    expect(isExpenseLocked([])).toBe(false);
    expect(isExpenseLocked([{ status: 'REJECTED' }])).toBe(false);
    expect(isExpenseLocked([{ status: 'REJECTED' }, { status: 'PENDING' }])).toBe(true);
    expect(isExpenseLocked([{ status: 'CONFIRMED' }])).toBe(true);
  });
});
