/** Phím của bàn phím nhập tiền. */
export const AMOUNT_KEYS = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '000',
  '0',
  'del',
] as const;
export type AmountKey = (typeof AMOUNT_KEYS)[number];

/** Số tiền tối đa cho phép nhập (khớp giới hạn `vnd` trong @keepay/shared). */
export const MAX_AMOUNT = 1_000_000_000;

/** Áp một phím lên số tiền hiện tại; vượt giới hạn thì giữ nguyên. */
export function applyAmountKey(current: number, key: AmountKey): number {
  if (key === 'del') return Math.floor(current / 10);
  const next = Number(`${current}${key}`);
  return next > MAX_AMOUNT ? current : next;
}
