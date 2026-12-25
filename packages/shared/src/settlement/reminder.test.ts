import { describe, expect, it } from 'vitest';
import { reminderNotice } from './reminder';

describe('reminderNotice', () => {
  it('nhắc theo khoản chi thì nêu tên khoản và nhóm', () => {
    expect(
      reminderNotice({ amount: 50_000, groupName: 'Đà Lạt', expense: 'Trà sữa' }).body,
    ).toContain('Bạn còn 50.000đ tiền Trà sữa trong nhóm Đà Lạt.');
  });
  it('tên nhóm đã có chữ Nhóm thì không lặp lại', () => {
    expect(reminderNotice({ amount: 50_000, groupName: 'Nhóm trọ' }).body).toContain(
      '50.000đ trong Nhóm trọ.',
    );
  });
  it('nhắc nợ chung thì chỉ nêu nhóm', () => {
    expect(reminderNotice({ amount: 50_000, groupName: 'Đà Lạt' }).body).toContain(
      'Bạn còn 50.000đ trong nhóm Đà Lạt.',
    );
  });
});
