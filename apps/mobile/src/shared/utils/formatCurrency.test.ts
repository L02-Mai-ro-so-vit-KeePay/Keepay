import { describe, expect, it } from 'vitest';
import { formatCurrency, formatSignedCurrency } from './formatCurrency';

describe('formatCurrency', () => {
  it('nhóm hàng nghìn bằng dấu chấm và hậu tố đ', () => {
    expect(formatCurrency(1070000)).toBe('1.070.000đ');
    expect(formatCurrency(0)).toBe('0đ');
    expect(formatCurrency(-350000)).toBe('-350.000đ');
  });
});

describe('formatSignedCurrency', () => {
  it('luôn có dấu, trừ số 0', () => {
    expect(formatSignedCurrency(700000)).toBe('+700.000đ');
    expect(formatSignedCurrency(-350000)).toBe('-350.000đ');
    expect(formatSignedCurrency(0)).toBe('0đ');
  });
});
