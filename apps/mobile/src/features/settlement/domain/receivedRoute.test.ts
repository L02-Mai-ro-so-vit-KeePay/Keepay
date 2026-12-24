import { expect, it } from 'vitest';
import { receivedRoute } from './receivedRoute';

it('chỉ kèm khoản chi khi lần trả gắn với một khoản chi', () => {
  const s = { fromUserId: 'b', amount: 50000 };
  expect(receivedRoute('g1', { ...s, expenseId: 'e1' })).toBe(
    '/group/g1/received?fromUserId=b&amount=50000&expenseId=e1',
  );
  for (const none of [s, { ...s, expenseId: null }])
    expect(receivedRoute('g1', none)).toBe('/group/g1/received?fromUserId=b&amount=50000');
});
