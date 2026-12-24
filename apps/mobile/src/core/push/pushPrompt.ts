import { useSyncExternalStore } from 'react';

/** Chỉ xin quyền thông báo sau khi người dùng vừa làm việc cần được báo lại (ghi khoản chi, báo đã chuyển). */
let useful = false;
const listeners = new Set<() => void>();

export function markPushUseful(): void {
  useful = true;
  listeners.forEach((l) => l());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const usePushUseful = () => useSyncExternalStore(subscribe, () => useful);
