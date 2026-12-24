import { describe, expect, it } from 'vitest';
import type { Balances } from './entities/Group';
import { canArchive, everyone, leaveBlocker } from './membership';

const balances = (over: Partial<Balances> = {}): Balances => ({
  net: {},
  debts: [],
  payable: [],
  pending: [],
  ...over,
});
const pending = (fromUserId: string, toUserId: string) => ({
  id: 's',
  fromUserId,
  toUserId,
  amount: 10,
  expenseId: null,
  createdAt: '2026-12-24T00:00:00.000Z',
});

it('canArchive: chỉ khi cả nhóm đã huề và không còn lần chuyển đang chờ', () => {
  expect(canArchive(balances({ net: { me: 0, a: 0 } }))).toBe(true);
  expect(canArchive(balances({ net: { me: 0, a: 5, b: -5 } }))).toBe(false);
  expect(canArchive(balances({ pending: [pending('a', 'b')] }))).toBe(false);
});

describe('leaveBlocker', () => {
  it('đã huề thì rời được, kể cả khi người khác còn nợ nhau', () => {
    expect(leaveBlocker(balances(), 'me')).toBeNull();
    expect(
      leaveBlocker(balances({ net: { me: 0, a: 5, b: -5 }, pending: [pending('a', 'b')] }), 'me'),
    ).toBeNull();
  });
  it('còn nợ hoặc còn được nhận thì báo đúng số tiền', () => {
    expect(leaveBlocker(balances({ net: { me: -50 } }), 'me')).toEqual({
      kind: 'owes',
      amount: 50,
    });
    expect(leaveBlocker(balances({ net: { me: 70 } }), 'me')).toEqual({ kind: 'owed', amount: 70 });
  });
  it('còn lần chuyển đang chờ, ở chiều nào cũng chưa rời được', () => {
    for (const p of [pending('me', 'a'), pending('a', 'me')])
      expect(leaveBlocker(balances({ pending: [p] }), 'me')).toEqual({ kind: 'pending' });
  });
});

it('everyone gồm cả người đã rời', () => {
  const group = {
    id: 'g',
    name: 'Nhóm',
    createdById: 'a',
    memberIds: ['a'],
    archivedAt: null,
    members: [{ id: 'a', displayName: 'An', avatarUrl: null }],
    formerMembers: [{ id: 'b', displayName: 'Ben', avatarUrl: null }],
  };
  expect(everyone(group).map((m) => m.displayName)).toEqual(['An', 'Ben']);
});
