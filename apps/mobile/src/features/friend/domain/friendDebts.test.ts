import { describe, expect, it } from 'vitest';
import type { Balances } from '@/features/group/domain/entities/Group';
import { filterFriends, friendDebtsOf } from './friendDebts';

const balances = (p: Partial<Balances>): Balances => ({
  net: {},
  debts: [],
  payable: [],
  pending: [],
  ...p,
});
const group = (groupId: string, p: Partial<Balances>) => ({
  groupId,
  groupName: `Nhóm ${groupId}`,
  balances: balances(p),
});

describe('friendDebtsOf', () => {
  it('cộng nợ hai chiều của cùng một người qua nhiều nhóm', () => {
    const r = friendDebtsOf('me', [
      group('1', { payable: [{ fromUserId: 'mai', toUserId: 'me', amount: 300 }] }),
      group('2', { payable: [{ fromUserId: 'me', toUserId: 'mai', amount: 100 }] }),
    ]);
    expect(r.mai).toMatchObject({ net: 200, pendingIn: 0, pendingOut: 0 });
    expect(r.mai?.groups.map((g) => g.amount)).toEqual([300, -100]);
  });
  it('bỏ qua nợ giữa hai người khác', () => {
    expect(
      friendDebtsOf('me', [
        group('1', { payable: [{ fromUserId: 'a', toUserId: 'b', amount: 50 }] }),
      ]),
    ).toEqual({});
  });
  it('lần chuyển đang chờ tách riêng, không tính vào số còn nợ', () => {
    const r = friendDebtsOf('me', [
      group('1', {
        pending: [
          {
            id: 's',
            fromUserId: 'mai',
            toUserId: 'me',
            amount: 300,
            expenseId: null,
            createdAt: '2026-12-01T00:00:00Z',
          },
        ],
      }),
    ]);
    expect(r.mai).toMatchObject({ net: 0, groups: [], pendingIn: 300, pendingOut: 0 });
  });
});

describe('filterFriends', () => {
  const friends = [
    { id: 'ngoc', displayName: 'Ngọc', phone: '0901111111', avatarUrl: null },
    { id: 'duc', displayName: 'Đức', phone: '0902222222', avatarUrl: null },
    { id: 'loc', displayName: 'Lộc', phone: '0903333333', avatarUrl: null },
  ];
  const debts = {
    ngoc: { friendId: 'ngoc', net: 500, groups: [], pendingOut: 0, pendingIn: 0 },
    duc: { friendId: 'duc', net: -200, groups: [], pendingOut: 0, pendingIn: 0 },
  };
  const ids = (q: string, f: 'all' | 'owesMe' | 'iOwe') =>
    filterFriends(friends, debts, q, f).map((x) => x.id);

  it('tìm không cần gõ dấu', () => {
    expect(ids('ngoc', 'all')).toEqual(['ngoc']);
    expect(ids('duc', 'all')).toEqual(['duc']);
  });
  it('tìm theo số điện thoại có khoảng trắng', () => {
    expect(ids('0903 333', 'all')).toEqual(['loc']);
  });
  it('lọc theo chiều nợ', () => {
    expect(ids('', 'owesMe')).toEqual(['ngoc']);
    expect(ids('', 'iOwe')).toEqual(['duc']);
    expect(ids('', 'all')).toHaveLength(3);
  });
});
