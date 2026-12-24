import { describe, expect, it } from 'vitest';
import { BANKS, bankNameOf } from './banks';

describe('danh sách ngân hàng', () => {
  it('mã BIN đúng 6 chữ số và không trùng', () => {
    const bins = BANKS.map((b) => b.bin);
    expect(new Set(bins).size).toBe(bins.length);
    for (const bin of bins) expect(bin).toMatch(/^\d{6}$/);
  });

  it('còn đủ các ngân hàng người dùng cũ có thể đã lưu', () => {
    const old =
      '970436 970415 970418 970405 970407 970422 970416 970432 970423 970403 970437 970441';
    const bins = BANKS.map((b) => b.bin);
    for (const bin of old.split(' ')) expect(bins).toContain(bin);
  });

  it('đổi mã BIN thành tên, mã lạ thì hiện mã', () => {
    expect(bankNameOf('970436')).toBe('Vietcombank');
    expect(bankNameOf('123')).toBe('Ngân hàng 123');
  });
});
