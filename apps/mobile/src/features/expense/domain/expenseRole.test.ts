import { describe, expect, it } from 'vitest';
import type { Expense, ExpenseSettlement } from './entities/Expense';
import { bankNameOf, roleIn } from './expenseRole';

const settlement = (p: Partial<ExpenseSettlement>): ExpenseSettlement => ({
  id: 's',
  fromUserId: 'b',
  toUserId: 'a',
  amount: 100,
  status: 'PENDING',
  createdAt: '2026-12-01T00:00:00Z',
  ...p,
});

const expense = (settlements: ExpenseSettlement[]): Expense => ({
  id: 'e1',
  groupId: 'g1',
  paidById: 'a',
  description: 'Ăn tối',
  amount: 900,
  billImageUrl: null,
  splits: [
    { userId: 'a', amount: 300, paidAmount: 0, status: 'payer' },
    { userId: 'b', amount: 300, paidAmount: 0, status: 'unpaid' },
    { userId: 'c', amount: 300, paidAmount: 0, status: 'unpaid' },
  ],
  progress: { paid: 0, total: 2 },
  settlements,
  createdAt: '2026-12-01T00:00:00Z',
});

describe('roleIn', () => {
  it('người trả hộ thấy các lần chuyển đang chờ mình xác nhận', () => {
    const r = roleIn(
      expense([settlement({ id: 'p' }), settlement({ id: 'ok', status: 'CONFIRMED' })]),
      'a',
      0,
    );
    expect(r).toEqual({ kind: 'payer', toConfirm: [expect.objectContaining({ id: 'p' })] });
  });
  it('người nợ: phần còn lại trừ cả khoản đã xác nhận lẫn đang chờ, bỏ khoản bị từ chối', () => {
    const r = roleIn(
      expense([
        settlement({ amount: 100, status: 'CONFIRMED' }),
        settlement({ amount: 50, status: 'PENDING' }),
        settlement({ amount: 999, status: 'REJECTED' }),
      ]),
      'b',
      1000,
    );
    expect(r).toMatchObject({ kind: 'debtor', share: 300, pending: 50, remaining: 150 });
  });
  it('người nợ: chỉ lần của mình còn chờ mới huỷ được', () => {
    const r = roleIn(
      expense([
        settlement({ id: 'cho' }),
        settlement({ id: 'xong', status: 'CONFIRMED' }),
        settlement({ id: 'nguoi-khac', fromUserId: 'c' }),
      ]),
      'b',
      1000,
    );
    expect(r.kind === 'debtor' && r.waiting.map((s) => s.id)).toEqual(['cho']);
  });
  it('không bao giờ âm khi chuyển dư', () => {
    const r = roleIn(expense([settlement({ amount: 500, status: 'CONFIRMED' })]), 'b', 1000);
    expect(r).toMatchObject({ remaining: 0 });
  });
  it('không mời trả quá số còn nợ trong nhóm', () => {
    expect(roleIn(expense([]), 'b', 120)).toMatchObject({ share: 300, remaining: 120 });
    expect(roleIn(expense([]), 'b', 0)).toMatchObject({ remaining: 0 });
  });
  it('người ngoài khoản chi chỉ xem', () => {
    expect(roleIn(expense([]), 'z', 0)).toEqual({ kind: 'viewer' });
  });
});

describe('bankNameOf', () => {
  it('tra tên theo BIN, không có thì hiện BIN', () => {
    expect(bankNameOf('970436')).toBe('Vietcombank');
    expect(bankNameOf('123')).toBe('Ngân hàng 123');
  });
});
