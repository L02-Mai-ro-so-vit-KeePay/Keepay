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
  it('dữ liệu lạ thì không điều hướng', () => {
    for (const d of [null, undefined, 'x', {}, { groupId: 1 }, { groupId: '' }])
      expect(routeForPush(d)).toBeNull();
  });
});
