import { describe, expect, it } from 'vitest';
import { formatCurrency, formatSignedCurrency } from './format';

describe('formatCurrency', () => {
  it('tách hàng nghìn bằng dấu chấm', () => {
    expect([0, 999, 1000, 1500000].map(formatCurrency)).toEqual([
      '0đ',
      '999đ',
      '1.000đ',
      '1.500.000đ',
    ]);
  });
  it('số âm có dấu trừ', () => expect(formatCurrency(-120000)).toBe('-120.000đ'));
});

it('formatSignedCurrency luôn ghi dấu, trừ số 0', () => {
  expect([700000, -350000, 0].map(formatSignedCurrency)).toEqual(['+700.000đ', '-350.000đ', '0đ']);
});
