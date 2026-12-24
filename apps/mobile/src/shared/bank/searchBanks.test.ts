import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BANKS } from '@keepay/shared';
import { describe, expect, it } from 'vitest';
import { searchBanks } from './searchBanks';

const names = (q: string) => searchBanks(BANKS, q).map((b) => b.name);

describe('searchBanks', () => {
  it.each([
    ['vcb', 'Vietcombank'],
    ['ngoai thuong', 'Vietcombank'],
    ['Ngoại Thương', 'Vietcombank'],
    ['mb', 'MB Bank'],
    ['mbbank', 'MB Bank'],
    ['ctg', 'VietinBank'],
    ['quân đội', 'MB Bank'],
    ['á châu', 'ACB'],
    ['scb', 'SCB'],
  ])('gõ "%s" thì %s đứng đầu', (q, expected) => {
    expect(names(q)[0]).toBe(expected);
  });

  it('chưa gõ thì trả đủ, gõ linh tinh thì không có kết quả', () => {
    expect(names('  ')).toHaveLength(BANKS.length);
    expect(names('khongcobanknay')).toEqual([]);
  });
});

it('ngân hàng nào cũng có logo đóng gói sẵn', () => {
  const map = readFileSync(join(__dirname, 'logos.ts'), 'utf8');
  const missing = BANKS.filter(
    ({ bin }) =>
      !map.includes(`'${bin}': require('../../../assets/banks/${bin}.webp')`) ||
      !existsSync(join(__dirname, `../../../assets/banks/${bin}.webp`)),
  );
  expect(missing).toEqual([]);
});
