import { describe, expect, it } from 'vitest';
import { shortDate, timeAgo } from './timeAgo';

const now = new Date('2026-12-08T12:00:00');
const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();

describe('timeAgo', () => {
  it.each([
    [30_000, 'Vừa xong'],
    [5 * 60_000, '5 phút trước'],
    [3 * 3_600_000, '3 giờ trước'],
    [2 * 86_400_000, '2 ngày trước'],
  ])('%i ms -> %s', (ms, text) => {
    expect(timeAgo(ago(ms), now)).toBe(text);
  });
  it('quá 7 ngày hiện ngày/tháng', () => {
    expect(timeAgo('2026-11-06T10:00:00', now)).toBe('6/11');
    expect(shortDate('2026-11-06T10:00:00')).toBe('6/11');
  });
});
