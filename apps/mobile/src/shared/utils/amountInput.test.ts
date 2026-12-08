import { describe, expect, it } from 'vitest';
import { applyAmountKey, MAX_AMOUNT } from './amountInput';

describe('applyAmountKey', () => {
  it('nối chữ số, "000" nhân 1000, "del" bỏ chữ số cuối', () => {
    expect(applyAmountKey(0, '5')).toBe(5);
    expect(applyAmountKey(12, '000')).toBe(12000);
    expect(applyAmountKey(12345, 'del')).toBe(1234);
    expect(applyAmountKey(0, 'del')).toBe(0);
  });
  it('không cho vượt số tiền tối đa', () => {
    expect(applyAmountKey(MAX_AMOUNT, '0')).toBe(MAX_AMOUNT);
    expect(applyAmountKey(2_000_000, '000')).toBe(2_000_000);
  });
});
