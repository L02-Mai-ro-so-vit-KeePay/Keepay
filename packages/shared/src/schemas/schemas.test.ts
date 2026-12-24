import { describe, expect, it } from 'vitest';
import {
  buildInviteLink,
  createExpenseSchema,
  parseInviteCode,
  phoneSchema,
  registerSchema,
} from './index';

describe('createExpenseSchema', () => {
  const ok = {
    description: 'Cơm trưa',
    amount: 100000,
    paidById: 'u1',
    splits: [
      { userId: 'u1', amount: 50000 },
      { userId: 'u2', amount: 50000 },
    ],
  };
  it('chấp nhận dữ liệu hợp lệ', () => {
    expect(createExpenseSchema.safeParse(ok).success).toBe(true);
  });
  it('từ chối khi tổng chia khác tổng tiền', () => {
    const bad = { ...ok, splits: [{ userId: 'u1', amount: 1 }] };
    expect(createExpenseSchema.safeParse(bad).success).toBe(false);
  });
});

describe('registerSchema', () => {
  it('từ chối mật khẩu ngắn', () => {
    const r = registerSchema.safeParse({ phone: '0901234567', password: '123', displayName: 'A' });
    expect(r.success).toBe(false);
  });
});

describe('phoneSchema', () => {
  it.each([
    ['0901234567', '0901234567'],
    ['+84 901 234 567', '0901234567'],
    ['84901234567', '0901234567'],
    ['090.123.4567', '0901234567'],
  ])('chuẩn hoá %s -> %s', (raw, expected) => {
    expect(phoneSchema.parse(raw)).toBe(expected);
  });
  it.each(['0123456789', '090123456', '09012345678', 'abc'])('từ chối %s', (raw) => {
    expect(phoneSchema.safeParse(raw).success).toBe(false);
  });
});

describe('parseInviteCode', () => {
  it('đọc được cả link lẫn mã trần, chuẩn hoá in hoa', () => {
    expect(parseInviteCode(buildInviteLink('AB12CD34'))).toBe('AB12CD34');
    expect(parseInviteCode(' ab12cd34 ')).toBe('AB12CD34');
  });
  it('trả null với nội dung QR lạ', () => {
    expect(parseInviteCode('https://example.com')).toBeNull();
    expect(parseInviteCode('keepay://invite/')).toBeNull();
  });
});
