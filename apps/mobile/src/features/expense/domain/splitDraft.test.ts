import { describe, expect, it } from 'vitest';
import type { Expense } from './entities/Expense';
import {
  clearLocks,
  doubleSharePercent,
  draftFrom,
  lockShare,
  previewSplit,
  resolveShares,
  toggleParticipant,
  unlockShare,
  type SplitDraft,
} from './splitDraft';

const draft = (p: Partial<SplitDraft>): SplitDraft => ({
  mode: 'equal',
  selected: [],
  amounts: {},
  percents: {},
  ...p,
});

describe('previewSplit', () => {
  it('chia đều cho người được chọn, tổng luôn khớp', () => {
    const r = previewSplit(100, draft({ selected: ['a', 'b', 'c'] }));
    expect(r.problem).toBeNull();
    expect(r.splits.reduce((s, x) => s + x.amount, 0)).toBe(100);
  });
  it('chia theo số tiền: báo còn thiếu / vượt', () => {
    expect(previewSplit(1000, draft({ mode: 'amount', amounts: { a: 400 } })).problem).toMatch(
      /^Còn 600/,
    );
    expect(
      previewSplit(1000, draft({ mode: 'amount', amounts: { a: 700, b: 400 } })).problem,
    ).toMatch(/^Vượt 100/);
    expect(
      previewSplit(1000, draft({ mode: 'amount', amounts: { a: 600, b: 400, c: 0 } })),
    ).toEqual({
      splits: [
        { userId: 'a', amount: 600 },
        { userId: 'b', amount: 400 },
      ],
      problem: null,
    });
  });
  it('chia theo %: chưa đủ 100% thì chặn', () => {
    expect(previewSplit(1000, draft({ mode: 'percent', percents: { a: 60 } })).problem).toBe(
      'Tổng đang là 60%, cần đúng 100%',
    );
    expect(
      previewSplit(1000, draft({ mode: 'percent', percents: { a: 60, b: 40 } })).splits,
    ).toEqual([
      { userId: 'a', amount: 600 },
      { userId: 'b', amount: 400 },
    ]);
  });
  it('chưa nhập tiền / chưa chọn ai', () => {
    expect(previewSplit(0, draft({ selected: ['a'] })).problem).toBe('Nhập số tiền trước');
    expect(previewSplit(100, draft({})).problem).toBe('Chọn ít nhất 1 người');
  });
});

describe('khoá phần của từng người', () => {
  const four = draft({ mode: 'percent', selected: ['a', 'b', 'c', 'd'] });

  it('chưa khoá ai thì chia đều', () => {
    expect(resolveShares(1000, four, 'percent')).toEqual({ a: 25, b: 25, c: 25, d: 25 });
  });
  it('khoá một người 40%, ba người còn lại mỗi người 20%', () => {
    const d = lockShare(four, 'percent', 'c', 40, 1000);
    expect(resolveShares(1000, d, 'percent')).toEqual({ a: 20, b: 20, c: 40, d: 20 });
    expect(previewSplit(1000, d).problem).toBeNull();
  });
  it('mở khoá hoặc tự cân bằng thì về chia đều', () => {
    const d = lockShare(four, 'percent', 'c', 40, 1000);
    expect(resolveShares(1000, unlockShare(d, 'percent', 'c'), 'percent')).toEqual({
      a: 25,
      b: 25,
      c: 25,
      d: 25,
    });
    expect(clearLocks(d, 'percent').percents).toEqual({});
  });
  it('khoá vượt tổng: người chưa khoá về 0 và bị chặn', () => {
    let d = lockShare(four, 'percent', 'a', 70, 1000);
    d = lockShare(d, 'percent', 'b', 35, 1000);
    expect(resolveShares(1000, d, 'percent')).toMatchObject({ c: 0, d: 0 });
    expect(previewSplit(1000, d).problem).toBe('Tổng đang là 105%, cần đúng 100%');
  });
  it('theo số tiền: phần lẻ vẫn khớp tổng, giá trị không vượt tổng', () => {
    const d = lockShare({ ...four, mode: 'amount' }, 'amount', 'a', 9999, 1000);
    expect(d.amounts.a).toBe(1000);
    const e = lockShare({ ...four, mode: 'amount' }, 'amount', 'a', 300, 1000);
    const { splits, problem } = previewSplit(1000, e);
    expect(problem).toBeNull();
    expect(splits.reduce((sum, x) => sum + x.amount, 0)).toBe(1000);
  });
  it('bỏ một người thì xoá cả phần đã khoá', () => {
    const d = toggleParticipant(lockShare(four, 'percent', 'c', 40, 1000), 'c');
    expect(resolveShares(1000, d, 'percent')).toEqual({ a: 34, b: 33, d: 33 });
  });
  it('gánh gấp đôi: 4 người là 40%, 3 người là 50%', () => {
    expect(doubleSharePercent(4)).toBe(40);
    expect(doubleSharePercent(3)).toBe(50);
  });
});

describe('draftFrom', () => {
  const saved = (amounts: Record<string, number>): Expense => ({
    id: 'e',
    groupId: 'g',
    paidById: 'a',
    description: 'Phở',
    amount: Object.values(amounts).reduce((s, x) => s + x, 0),
    billImageUrl: null,
    splits: Object.entries(amounts).map(([userId, amount]) => ({
      userId,
      amount,
      paidAmount: 0,
      status: 'unpaid',
    })),
    progress: { paid: 0, total: 0 },
    settlements: [],
    createdAt: '2026-12-01T00:00:00Z',
  });
  it('chia đều (lệch 1đ do làm tròn) mở lại vẫn là chia đều, bỏ người 0đ', () => {
    const d = draftFrom(saved({ a: 34, b: 33, c: 33, z: 0 }));
    expect(d).toMatchObject({ mode: 'equal', selected: ['a', 'b', 'c'], amounts: {} });
  });
  it('chia riêng giữ đúng số cũ; đổi tổng thì báo phần chưa chia', () => {
    const d = draftFrom(saved({ a: 100, b: 300 }));
    expect(previewSplit(400, d)).toEqual({
      splits: [
        { userId: 'a', amount: 100 },
        { userId: 'b', amount: 300 },
      ],
      problem: null,
    });
    expect(previewSplit(500, d).problem).toBe('Còn 100đ chưa chia');
  });
});
