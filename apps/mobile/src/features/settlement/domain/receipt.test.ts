import { describe, expect, it } from 'vitest';
import { receiptOf } from './receipt';

const split = (paidAmount: number) => ({
  splits: [{ userId: 'b', amount: 300, paidAmount, status: 'unpaid' as const }],
});
const settled = { net: { a: 0, b: 0 }, debts: [], pending: [] };
const owing = {
  net: { a: 100, b: -100 },
  debts: [{ fromUserId: 'b', toUserId: 'a', amount: 100 }],
  pending: [],
};

describe('receiptOf', () => {
  it('trả hết và không ai nợ ai', () => {
    expect(receiptOf('b', settled, split(300))).toEqual({
      full: true,
      stillOwes: 0,
      groupSettled: true,
    });
  });
  it('trả đủ khoản này nhưng còn nợ khoản khác trong nhóm', () => {
    expect(receiptOf('b', owing, split(300))).toEqual({
      full: true,
      stillOwes: 100,
      groupSettled: false,
    });
  });
  it('trả một phần khoản chi thì chưa đủ', () => {
    expect(receiptOf('b', owing, split(200)).full).toBe(false);
  });
  it('trả chung công nợ nhóm thì tính theo số dư nhóm', () => {
    expect(receiptOf('b', owing, null).full).toBe(false);
    expect(receiptOf('b', settled, null).full).toBe(true);
  });
  it('còn lần trả đang chờ thì nhóm chưa sòng phẳng', () => {
    const pending = [
      { id: 's', fromUserId: 'c', toUserId: 'a', amount: 1, expenseId: null, createdAt: '' },
    ];
    expect(receiptOf('b', { ...settled, pending }, null).groupSettled).toBe(false);
  });
});
