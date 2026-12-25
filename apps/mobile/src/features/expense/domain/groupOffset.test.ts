import { describe, expect, it } from 'vitest';
import type { Balances } from '@/features/group/domain/entities/Group';
import type { Expense } from './entities/Expense';
import { applyGroupOffset, owedInGroup } from './groupOffset';

const expense: Expense = {
  id: 'e1',
  groupId: 'g',
  paidById: 'a',
  description: 'Lẩu',
  amount: 900,
  billImageUrl: null,
  splits: [
    { userId: 'a', amount: 300, paidAmount: 300, status: 'payer' },
    { userId: 'b', amount: 300, paidAmount: 0, status: 'unpaid' },
    { userId: 'c', amount: 300, paidAmount: 0, status: 'unpaid' },
  ],
  progress: { paid: 0, total: 2 },
  settlements: [],
  createdAt: '2026-12-01T00:00:00Z',
};
const balances = (p: Partial<Balances>): Balances => ({
  net: {},
  debts: [],
  payable: [],
  pending: [],
  ...p,
});

describe('applyGroupOffset', () => {
  it('trả chung đã xác nhận -> bù trừ và tính vào tiến độ; người còn nợ giữ nguyên', () => {
    const r = applyGroupOffset(
      expense,
      balances({
        net: { a: 300, b: 0, c: -300 },
        payable: [{ fromUserId: 'c', toUserId: 'a', amount: 300 }],
      }),
    );
    expect(r.splits.map((s) => s.status)).toEqual(['payer', 'offset', 'unpaid']);
    expect(r.progress).toEqual({ paid: 1, total: 2 });
  });
  it('Công nợ bảo chuyển cho người khác hoặc ít hơn phần này -> tính trong công nợ nhóm', () => {
    const r = applyGroupOffset(
      expense,
      balances({
        net: { a: 40, b: -340, c: -300, d: 600 },
        payable: [
          { fromUserId: 'b', toUserId: 'd', amount: 300 },
          { fromUserId: 'b', toUserId: 'a', amount: 40 },
          { fromUserId: 'c', toUserId: 'd', amount: 300 },
        ],
      }),
    );
    expect(r.splits.map((s) => s.status)).toEqual(['payer', 'inGroup', 'inGroup']);
    expect(r.progress.paid).toBe(0);
  });
  it('trả chung đang chờ -> chờ xác nhận, chưa tính vào tiến độ', () => {
    const r = applyGroupOffset(expense, balances({ net: { a: 600, b: -300, c: -300 } }));
    expect(r.splits.map((s) => s.status)).toEqual(['payer', 'pending', 'pending']);
    expect(r.progress.paid).toBe(0);
  });
});

describe('owedInGroup', () => {
  it('cộng mọi khoản người đó còn phải chuyển', () => {
    const b = balances({
      payable: [
        { fromUserId: 'b', toUserId: 'a', amount: 100 },
        { fromUserId: 'b', toUserId: 'c', amount: 50 },
        { fromUserId: 'c', toUserId: 'a', amount: 7 },
      ],
    });
    expect(owedInGroup(b, 'b')).toBe(150);
    expect(owedInGroup(b, 'a')).toBe(0);
  });
});
