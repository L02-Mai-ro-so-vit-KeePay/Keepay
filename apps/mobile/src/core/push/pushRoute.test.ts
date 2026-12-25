import { describe, expect, it } from 'vitest';
import { routeForPush } from './pushRoute';

describe('routeForPush', () => {
  it('có khoản chi thì mở chi tiết khoản chi', () => {
    expect(routeForPush({ type: 'settlement', groupId: 'g', expenseId: 'e' })).toBe(
      '/group/g/expense/e',
    );
  });
  it('chỉ có nhóm thì mở nhóm', () => {
    expect(routeForPush({ type: 'settlement', groupId: 'g' })).toBe('/group/g');
  });
  it('lời nhắc nợ mở khoản chi, hoặc thẳng tab Công nợ khi nhắc nợ chung', () => {
    expect(routeForPush({ type: 'reminder', groupId: 'g', expenseId: 'e' })).toBe(
      '/group/g/expense/e',
    );
    expect(routeForPush({ type: 'reminder', groupId: 'g' })).toBe('/group/g?tab=debts');
  });
  it('lời mời kết bạn và lời đồng ý thì mở tab Bạn bè', () => {
    expect(routeForPush({ type: 'friend_request' })).toBe('/friends');
    expect(routeForPush({ type: 'friend_accepted' })).toBe('/friends');
  });
  it('dữ liệu lạ thì không điều hướng', () => {
    for (const d of [null, undefined, 'x', {}, { groupId: 1 }, { groupId: '' }])
      expect(routeForPush(d)).toBeNull();
  });
});
