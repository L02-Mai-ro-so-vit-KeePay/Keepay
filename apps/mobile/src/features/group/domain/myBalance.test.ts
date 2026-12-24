import { describe, expect, it } from 'vitest';
import type { Balances } from './entities/Group';
import { mineFirst, myBalance } from './myBalance';

const debt = (fromUserId: string, toUserId: string, amount: number) => ({
  fromUserId,
  toUserId,
  amount,
});
const pending = (from: string, to: string, amount: number) => ({
  ...debt(from, to, amount),
  id: `${from}-${to}`,
  expenseId: null,
  createdAt: '2026-12-25T00:00:00Z',
});
const balances = (b: Partial<Balances>): Balances => ({
  net: {},
  debts: [],
  payable: [],
  pending: [],
  ...b,
});

describe('myBalance', () => {
  it('đã báo chuyển thì không còn tính vào số phải trả', () => {
    const b = balances({
      net: { me: -300 },
      payable: [debt('me', 'an', 100)],
      pending: [pending('me', 'an', 200), pending('binh', 'an', 50)],
    });
    expect(myBalance(b, 'me')).toEqual({ open: -100, pendingOut: 200, pendingIn: 0 });
  });

  it('người nhận thấy số còn được nhận và số chờ mình xác nhận', () => {
    const b = balances({
      payable: [debt('me', 'an', 100), debt('binh', 'an', 30)],
      pending: [pending('me', 'an', 200)],
    });
    expect(myBalance(b, 'an')).toEqual({ open: 130, pendingOut: 0, pendingIn: 200 });
  });
});

it('mineFirst: khoản của tôi lên đầu', () => {
  const list = [debt('a', 'b', 1), debt('me', 'b', 2), debt('c', 'd', 3), debt('a', 'me', 4)];
  expect(mineFirst(list, 'me').map((d) => d.amount)).toEqual([2, 4, 1, 3]);
});
