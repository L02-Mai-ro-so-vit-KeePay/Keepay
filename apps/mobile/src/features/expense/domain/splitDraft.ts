import { splitByPercent, splitEqually } from '@keepay/shared';
import type { Expense } from './entities/Expense';
import { isEvenSplit } from './expenseStats';

export type SplitMode = 'equal' | 'amount' | 'percent';
/** Hai chế độ cho sửa phần của từng người. */
export type EditableMode = Exclude<SplitMode, 'equal'>;

export interface SplitDraft {
  mode: SplitMode;
  /** Người tham gia: chia đều cho họ, hoặc cho họ chia nhau phần chưa khoá. */
  selected: string[];
  /** Chỉ chứa người đã khoá; người còn lại tự gánh phần dư (xem `resolveShares`). */
  amounts: Record<string, number>;
  percents: Record<string, number>;
}

export interface SplitPreview {
  splits: { userId: string; amount: number }[];
  /** Thông báo để người dùng sửa; null = hợp lệ, cho phép tiếp tục. */
  problem: string | null;
}

/** Bản nháp dựng lại từ khoản chi đã lưu: chia đều thì giữ chia đều, còn lại khoá đúng số cũ. */
export function draftFrom(e: Expense): SplitDraft {
  const parts = e.splits.filter((s) => s.amount > 0);
  const even = isEvenSplit({ ...e, splits: parts });
  return {
    mode: even ? 'equal' : 'amount',
    selected: parts.map((s) => s.userId),
    amounts: even ? {} : Object.fromEntries(parts.map((s) => [s.userId, s.amount])),
    percents: {},
  };
}

const without = (values: Record<string, number>, id: string) =>
  Object.fromEntries(Object.entries(values).filter(([key]) => key !== id));

const keyOf = (mode: EditableMode) => (mode === 'percent' ? 'percents' : 'amounts');
const wholeOf = (mode: EditableMode, total: number) => (mode === 'percent' ? 100 : total);

export function isLocked(d: SplitDraft, mode: EditableMode, id: string): boolean {
  return d[keyOf(mode)][id] !== undefined;
}

/** Số tiền hoặc % của từng người: người đã khoá giữ nguyên, phần còn lại chia đều. */
export function resolveShares(
  total: number,
  d: SplitDraft,
  mode: EditableMode,
): Record<string, number> {
  const locked = d[keyOf(mode)];
  const free = d.selected.filter((id) => locked[id] === undefined);
  const rest = wholeOf(mode, total) - Object.values(locked).reduce((s, v) => s + v, 0);
  const out: Record<string, number> = { ...locked };
  if (free.length > 0 && rest > 0)
    for (const s of splitEqually(rest, free)) out[s.userId] = s.amount;
  else for (const id of free) out[id] = 0;
  return out;
}

/** Đặt phần của một người rồi khoá lại, để những người khác tự cân phần còn lại. */
export function lockShare(
  d: SplitDraft,
  mode: EditableMode,
  id: string,
  value: number,
  total: number,
): SplitDraft {
  const key = keyOf(mode);
  const clamped = Math.min(wholeOf(mode, total), Math.max(0, Math.round(value)));
  return { ...d, [key]: { ...d[key], [id]: clamped } };
}

/** Mở khoá: người này quay lại nhóm chia đều phần còn lại. */
export function unlockShare(d: SplitDraft, mode: EditableMode, id: string): SplitDraft {
  const key = keyOf(mode);
  return {
    ...d,
    [key]: without(d[key], id),
    selected: d.selected.includes(id) ? d.selected : [...d.selected, id],
  };
}

export function clearLocks(d: SplitDraft, mode: EditableMode): SplitDraft {
  return { ...d, [keyOf(mode)]: {} };
}

/** Thêm / bỏ người khỏi khoản chi; bỏ ra thì xoá luôn phần đã khoá. */
export function toggleParticipant(d: SplitDraft, id: string): SplitDraft {
  if (!d.selected.includes(id)) return { ...d, selected: [...d.selected, id] };
  return {
    ...d,
    amounts: without(d.amounts, id),
    percents: without(d.percents, id),
    selected: d.selected.filter((x) => x !== id),
  };
}

/** % của người gánh gấp đôi những người còn lại. */
export function doubleSharePercent(people: number): number {
  return Math.round(200 / (people + 1));
}

/** Những người có phần > 0 theo %, để gửi lên server. */
export function percentParts(total: number, d: SplitDraft) {
  return Object.entries(resolveShares(total, d, 'percent'))
    .filter(([, p]) => p > 0)
    .map(([userId, percent]) => ({ userId, percent }));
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
    const splits = Object.entries(resolveShares(total, d, 'amount'))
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
  const parts = percentParts(total, d);
  const sum = parts.reduce((s, p) => s + p.percent, 0);
  if (Math.abs(sum - 100) > 1e-9)
    return { splits: [], problem: `Tổng đang là ${sum}%, cần đúng 100%` };
  return { splits: splitByPercent(total, parts), problem: null };
}
