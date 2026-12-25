import * as SecureStore from 'expo-secure-store';

const KEY = 'keepay.introSeen';
/** Chưa đọc được thì coi như đã xem, để lỗi bộ nhớ máy không bắt xem lại mỗi lần mở app. */
let seen = true;

export async function loadIntroSeen(): Promise<void> {
  seen = await SecureStore.getItemAsync(KEY).then(
    (value) => value !== null,
    () => true,
  );
}

export const isIntroSeen = () => seen;

export function markIntroSeen(): void {
  seen = true;
  void SecureStore.setItemAsync(KEY, '1').catch(() => {});
}
