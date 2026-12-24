import { describe, expect, it } from 'vitest';
import type { GroupSummary, Summary } from '../entities/Summary';
import {
  GetSummaryUseCase,
  greetingFor,
  groupStatus,
  pendingCount,
  sortGroups,
} from './summary.usecases';

describe('greetingFor', () => {
  it.each([
    [7, 'Chào buổi sáng,'],
    [12, 'Chào buổi trưa,'],
    [15, 'Chào buổi chiều,'],
    [21, 'Chào buổi tối,'],
  ])('%i giờ -> %s', (hour, text) => {
    expect(greetingFor(hour)).toBe(text);
  });
});

it('pendingCount gộp việc cần xác nhận và việc cần trả', async () => {
  const summary = { actions: { toConfirm: [{}], toPay: [{}, {}] } } as unknown as Summary;
  expect(pendingCount(await new GetSummaryUseCase({ get: async () => summary }).execute())).toBe(3);
});

const group = (id: string, p: Partial<GroupSummary>): GroupSummary => ({
  id,
  name: id,
  archived: false,
  memberCount: 2,
  expenseCount: 1,
  net: 0,
  open: 0,
  lastActivityAt: null,
  ...p,
});

it('sortGroups: nhóm còn nợ lên trước, rồi theo hoạt động mới nhất', () => {
  const list = [
    group('huề-cũ', { lastActivityAt: '2026-12-01T00:00:00Z' }),
    group('trống', { expenseCount: 0 }),
    group('huề-mới', { lastActivityAt: '2026-12-20T00:00:00Z' }),
    group('còn-nợ', { net: -5, open: -5, lastActivityAt: '2026-11-01T00:00:00Z' }),
  ];
  expect(sortGroups(list).map((g) => g.id)).toEqual(['còn-nợ', 'huề-mới', 'huề-cũ', 'trống']);
});

it.each([
  [{ net: 5, open: 5 }, 'Nhận về'],
  [{ net: -5, open: -5 }, 'Cần trả'],
  [{ net: -5, open: 0 }, 'Chờ xác nhận'],
  [{ expenseCount: 0 }, 'Chưa có khoản chi'],
  [{}, 'Đã xong'],
])('groupStatus %o -> %s', (p, text) => {
  expect(groupStatus(group('g', p))).toBe(text);
});
