import { toAscii, type Bank } from '@keepay/shared';

/** Bỏ dấu, khoảng trắng và ký tự lạ để "Ngoại thương", "ngoai thuong" và "MB Bank", "mbbank" đều khớp. */
const fold = (s: string) =>
  toAscii(s)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

/** Tìm theo mã, tên ngắn, tên đầy đủ, tên cũ; trùng đầu mã hoặc đầu tên ngắn thì lên trước. */
export function searchBanks(banks: readonly Bank[], query: string): Bank[] {
  const q = fold(query);
  if (!q) return [...banks];
  const rank = (b: Bank) => {
    const short = [b.code, b.name].map(fold);
    if (short.includes(q)) return 0;
    if (short.some((s) => s.startsWith(q))) return 1;
    return [...short, fold(b.fullName), fold(b.alias ?? '')].some((s) => s.includes(q)) ? 2 : 3;
  };
  return banks
    .map((bank) => ({ bank, rank: rank(bank) }))
    .filter((x) => x.rank < 3)
    .sort((a, b) => a.rank - b.rank)
    .map((x) => x.bank);
}
