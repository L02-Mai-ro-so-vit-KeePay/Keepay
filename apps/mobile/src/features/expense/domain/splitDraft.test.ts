import { describe, expect, it } from 'vitest';
import { previewSplit, type SplitDraft } from './splitDraft';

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
