import { useSyncExternalStore } from 'react';

/** Số thông báo chưa xem, để thanh dưới hiện chấm ở mọi tab chứ không chỉ khi mở trang chủ. */
let unread = 0;
const listeners = new Set<() => void>();

export function setUnread(next: number): void {
  if (next === unread) return;
  unread = next;
  listeners.forEach((l) => l());
}

export const unreadCount = () => unread;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useUnread = () => useSyncExternalStore(subscribe, unreadCount);
