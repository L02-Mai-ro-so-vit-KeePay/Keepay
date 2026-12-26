import { describe, expect, it } from 'vitest';
import type { Expense } from './entities/Expense';
import { collectedOf, debtorsOf, isEvenSplit, splitSummary } from './expenseStats';

const expense = (splits: Expense['splits']): Expense => ({
  id: 'e',
  groupId: 'g',
  paidById: 'a',
  description: 'Ăn tối',
  amount: splits.reduce((s, x) => s + x.amount, 0),
  billImageUrl: null,
  splits,
  progress: { paid: 0, total: splits.length - 1 },
  settlements: [],
  createdAt: '2026-12-01T00:00:00Z',
});

describe('collectedOf', () => {
  it('không tính phần của người trả hộ, chuyển dư không vượt phần phải trả', () => {
    expect(
      collectedOf(
        expense([
          { userId: 'a', amount: 300, paidAmount: 300, status: 'payer' },
          { userId: 'b', amount: 300, paidAmount: 500, status: 'paid' },
          { userId: 'c', amount: 300, paidAmount: 100, status: 'unpaid' },
        ]),
      ),
    ).toEqual({ received: 400, offset: 0, expected: 600, ownShare: 300 });
  });
  it('người trả hộ không tham gia khoản chi', () => {
    expect(
      collectedOf(expense([{ userId: 'b', amount: 300, paidAmount: 0, status: 'unpaid' }])),
    ).toEqual({ received: 0, offset: 0, expected: 300, ownShare: 0 });
  });
  it('phần đã bù trừ tách riêng khỏi tiền đã nhận', () => {
    expect(
      collectedOf(
        expense([
          { userId: 'b', amount: 300, paidAmount: 100, status: 'offset' },
          { userId: 'c', amount: 300, paidAmount: 300, status: 'paid' },
        ]),
      ),
    ).toMatchObject({ received: 400, offset: 200, expected: 600 });
  });
});

describe('debtorsOf', () => {
  it('bỏ người trả hộ và phần 0đ', () => {
    const e = expense([
      { userId: 'a', amount: 300, paidAmount: 300, status: 'payer' },
      { userId: 'b', amount: 300, paidAmount: 0, status: 'unpaid' },
      { userId: 'c', amount: 0, paidAmount: 0, status: 'payer' },
    ]);
    expect(debtorsOf(e).map((s) => s.userId)).toEqual(['b']);
  });
});

describe('isEvenSplit', () => {
  const split = (userId: string, amount: number) =>
    ({ userId, amount, paidAmount: 0, status: 'unpaid' }) as const;
  it('lệch 1đ do làm tròn vẫn là chia đều', () => {
    expect(isEvenSplit(expense([split('b', 34), split('c', 33), split('d', 33)]))).toBe(true);
    expect(isEvenSplit(expense([split('b', 60), split('c', 40)]))).toBe(false);
  });
});

describe('splitSummary', () => {
  const three = expense([
    { userId: 'a', amount: 300, paidAmount: 0, status: 'payer' },
    { userId: 'b', amount: 300, paidAmount: 0, status: 'unpaid' },
    { userId: 'c', amount: 300, paidAmount: 0, status: 'unpaid' },
  ]);
  it('tôi trả hộ thì đếm các bạn phải trả tôi', () => {
    expect(splitSummary(three, 'a')).toBe('Đã chia cho 2 bạn.');
  });
  it('bạn khác trả hộ thì đếm cả tôi', () => {
    expect(splitSummary(three, 'b')).toBe('Đã chia cho 2 người.');
  });
  it('không ai phải trả lại thì chỉ báo đã ghi', () => {
    const own = expense([{ userId: 'a', amount: 300, paidAmount: 0, status: 'payer' }]);
    expect(splitSummary(own, 'a')).toBe('Đã ghi khoản chi.');
  });
});
