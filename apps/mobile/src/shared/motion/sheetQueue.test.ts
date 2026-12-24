import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { acquireSheetSlot } from './sheetQueue';

describe('acquireSheetSlot', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('bảng thứ hai chỉ mở sau khi bảng đầu đóng hẳn', () => {
    const [a, b] = [vi.fn(), vi.fn()];
    const closeA = acquireSheetSlot(a);
    const closeB = acquireSheetSlot(b);
    expect(a).toHaveBeenCalledOnce();
    expect(b).not.toHaveBeenCalled();
    closeA();
    vi.runAllTimers();
    expect(b).toHaveBeenCalledOnce();
    closeB();
    vi.runAllTimers();
  });

  it('bỏ mở khi còn đang chờ thì không hiện nữa, và không chặn bảng sau', () => {
    const [a, b, c] = [vi.fn(), vi.fn(), vi.fn()];
    const closeA = acquireSheetSlot(a);
    acquireSheetSlot(b)();
    closeA();
    vi.runAllTimers();
    expect(b).not.toHaveBeenCalled();
    acquireSheetSlot(c)();
    expect(c).toHaveBeenCalledOnce();
    vi.runAllTimers();
  });
});
