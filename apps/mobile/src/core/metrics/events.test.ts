import { describe, expect, it } from 'vitest';
import { apiRouteOf, screenNameOf, yesNo } from './events';

describe('screenNameOf', () => {
  it('bỏ nhóm route và gọi màn gốc là home', () => {
    expect(screenNameOf(['(main)'])).toBe('home');
    expect(screenNameOf(['(main)', 'friends'])).toBe('friends');
  });
  it('giữ tên tham số, không có giá trị thật', () => {
    expect(screenNameOf(['group', '[id]', 'expense', '[expenseId]'])).toBe(
      'group/[id]/expense/[expenseId]',
    );
  });
});

describe('apiRouteOf', () => {
  it('thay id và bỏ query', () => {
    expect(apiRouteOf('post', '/groups/cm4x8k2p10000abcd1234efgh/settlements?cursor=abc')).toBe(
      'POST /groups/:id/settlements',
    );
  });
  it('không để lọt số điện thoại, mã mời hay đường dẫn lạ', () => {
    expect(apiRouteOf('get', '/friends/0901234567')).toBe('GET /friends/:id');
    expect(apiRouteOf('get', '/friends/Nguyen%20An')).toBe('GET /friends/:id');
  });
  it('giữ nguyên route tĩnh', () => {
    expect(apiRouteOf('get', '/users/me/summary')).toBe('GET /users/me/summary');
    expect(apiRouteOf()).toBe('GET ');
  });
});

it('yesNo đổi giá trị có hoặc không thành chữ', () => {
  expect([yesNo('ảnh'), yesNo(undefined)]).toEqual(['yes', 'no']);
});
