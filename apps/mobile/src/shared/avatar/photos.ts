import { useSyncExternalStore } from 'react';

interface Person {
  id: string;
  avatarUrl: string | null;
}

/**
 * Ảnh đại diện theo id người dùng. Avatar nằm ở hơn 20 chỗ mà chỉ biết id, nên tầng data ghi ảnh vào đây
 * mỗi khi nhận được người từ máy chủ, thay vì truyền URL qua mọi màn.
 */
const photos = new Map<string, string>();
const listeners = new Set<() => void>();

export function rememberPhotos(people: readonly Person[]): void {
  let changed = false;
  for (const { id, avatarUrl } of people) {
    if ((photos.get(id) ?? null) === avatarUrl) continue;
    if (avatarUrl) photos.set(id, avatarUrl);
    else photos.delete(id);
    changed = true;
  }
  if (changed) listeners.forEach((l) => l());
}

export const photoOf = (id: string): string | null => photos.get(id) ?? null;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const usePhoto = (id: string): string | null =>
  useSyncExternalStore(subscribe, () => photoOf(id));
