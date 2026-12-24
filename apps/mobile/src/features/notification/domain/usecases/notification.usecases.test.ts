import { describe, expect, it, vi } from 'vitest';
import type { NotificationRepository } from '../repositories/NotificationRepository';
import { badgeText, OpenNotificationsUseCase } from './notification.usecases';

const item = (id: string, createdAt: string) => ({
  id,
  title: 't',
  body: 'b',
  data: {},
  readAt: null,
  createdAt,
});
const page = { items: [item('2', '2026-12-24T02:00:00Z'), item('1', '2026-12-24T01:00:00Z')] };
const repo = (items = page.items): NotificationRepository => ({
  page: vi.fn(async () => ({ items, nextCursor: null })),
  markRead: vi.fn(async () => {}),
});

describe('OpenNotificationsUseCase', () => {
  it('mở trang đầu thì đánh dấu đã xem tới thông báo mới nhất đang hiện', async () => {
    const r = repo();
    const result = await new OpenNotificationsUseCase(r).execute(null);
    expect(r.markRead).toHaveBeenCalledWith('2026-12-24T02:00:00Z');
    expect(result.items[0]!.readAt).toBeNull();
  });
  it('trang sau hoặc danh sách trống thì không đánh dấu', async () => {
    const r = repo();
    await new OpenNotificationsUseCase(r).execute('con-tro');
    expect(r.markRead).not.toHaveBeenCalled();
    const empty = repo([]);
    await new OpenNotificationsUseCase(empty).execute(null);
    expect(empty.markRead).not.toHaveBeenCalled();
  });
  it('đánh dấu lỗi vẫn hiện danh sách', async () => {
    const r = { ...repo(), markRead: vi.fn(async () => Promise.reject(new Error('mạng'))) };
    expect((await new OpenNotificationsUseCase(r).execute(null)).items).toHaveLength(2);
  });
});

it('badgeText rút gọn số lớn', () => {
  expect([1, 9, 10].map(badgeText)).toEqual(['1', '9', '9+']);
});
