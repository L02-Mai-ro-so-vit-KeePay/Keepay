import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';

const KEY = 'keepay.guidesSeen';
/** null = chưa đọc được: coi như đã xem, để lỗi bộ nhớ máy không bắt xem lại mãi. */
let seen: Set<string> | null = null;

export async function loadGuidesSeen(): Promise<void> {
  seen = await SecureStore.getItemAsync(KEY).then(
    (value) => new Set(value?.split(',')),
    () => null,
  );
}

const subscribers = new Set<() => void>();

/** Tự vẽ lại khi hướng dẫn vừa được xem xong ở bất kỳ màn nào. */
export function useGuideSeen(id: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      subscribers.add(notify);
      return () => subscribers.delete(notify);
    },
    () => !seen || seen.has(id),
  );
}

export function markGuideSeen(id: string): void {
  if (!seen) return;
  seen.add(id);
  subscribers.forEach((notify) => notify());
  void SecureStore.setItemAsync(KEY, [...seen].join(',')).catch(() => {});
}
