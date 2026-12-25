import { describe, expect, it } from 'vitest';
import type { Expense } from '@/features/expense/domain/entities/Expense';
import { viewExpense } from './expenseView';

const base: Expense = {
  id: 'e1',
  groupId: 'g',
  paidById: 'a',
  description: 'Lẩu',
  amount: 900,
  billImageUrl: null,
  splits: [
    { userId: 'a', amount: 300, paidAmount: 300, status: 'payer' },
    { userId: 'b', amount: 300, paidAmount: 300, status: 'paid' },
    { userId: 'c', amount: 300, paidAmount: 0, status: 'unpaid' },
  ],
  progress: { paid: 1, total: 2 },
  settlements: [],
  createdAt: '2026-12-01T00:00:00Z',
};

describe('viewExpense', () => {
  it('người trả hộ: được nhận phần của người khác, badge tiến độ', () => {
    expect(viewExpense(base, 'a')).toMatchObject({
      myDelta: 600,
      badge: { label: '1/2 đã trả', tone: 'pending' },
      ratio: 0.5,
    });
  });
  it('người nợ chưa trả: âm phần mình, nổi bật', () => {
    expect(viewExpense(base, 'c')).toMatchObject({
      myDelta: -300,
      badge: { label: 'Bạn chưa trả' },
      needsMyPayment: true,
    });
  });
  it('phần tính trong công nợ nhóm: không đỏ, không mời trả', () => {
    const e = {
      ...base,
      splits: base.splits.map((s) => (s.userId === 'c' ? { ...s, status: 'inGroup' as const } : s)),
    };
    expect(viewExpense(e, 'c')).toMatchObject({
      myDelta: null,
      settledShare: 300,
      badge: { label: 'Trong công nợ', tone: 'neutral' },
      needsMyPayment: false,
    });
  });
  it('người nợ đã trả / người ngoài khoản chi', () => {
    expect(viewExpense(base, 'b').badge.label).toBe('Bạn đã trả');
    expect(viewExpense(base, 'z').myDelta).toBeNull();
  });
});
