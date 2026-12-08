import { splitByPercent, splitEqually } from '@keepay/shared';

export type SplitMode = 'equal' | 'amount' | 'percent';

export interface SplitDraft {
  mode: SplitMode;
  /** Người tham gia (chia đều); với 2 chế độ còn lại, người có giá trị > 0 là tham gia. */
  selected: string[];
  amounts: Record<string, number>;
  percents: Record<string, number>;
}

export interface SplitPreview {
  splits: { userId: string; amount: number }[];
  /** Thông báo để người dùng sửa; null = hợp lệ, cho phép tiếp tục. */
  problem: string | null;
}

/**
 * Xem trước phần của từng người khi đang nhập, để màn chia tiền hiện số ngay
 * và chặn "Tiếp tục" khi tổng chưa khớp (thiết kế 32: chia % chưa đủ 100%).
 */
export function previewSplit(total: number, d: SplitDraft): SplitPreview {
  if (total <= 0) return { splits: [], problem: 'Nhập số tiền trước' };
  if (d.mode === 'equal') {
    if (d.selected.length === 0) return { splits: [], problem: 'Chọn ít nhất 1 người' };
    return { splits: splitEqually(total, d.selected), problem: null };
  }
  if (d.mode === 'amount') {
    const splits = Object.entries(d.amounts)
      .filter(([, a]) => a > 0)
      .map(([userId, amount]) => ({ userId, amount }));
    const sum = splits.reduce((s, x) => s + x.amount, 0);
    const diff = total - sum;
    return {
      splits,
      problem:
        diff === 0
          ? null
          : diff > 0
            ? `Còn ${diff.toLocaleString('vi-VN')}đ chưa chia`
            : `Vượt ${(-diff).toLocaleString('vi-VN')}đ`,
    };
  }
  const parts = Object.entries(d.percents)
    .filter(([, p]) => p > 0)
    .map(([userId, percent]) => ({ userId, percent }));
  const sum = parts.reduce((s, p) => s + p.percent, 0);
  if (Math.abs(sum - 100) > 1e-9)
    return { splits: [], problem: `Tổng đang là ${sum}%, cần đúng 100%` };
  return { splits: splitByPercent(total, parts), problem: null };
}
