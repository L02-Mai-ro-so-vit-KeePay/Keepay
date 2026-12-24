import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Appearance, Platform } from 'react-native';
import { applyPalette } from '@/shared/theme/themed';
import { DEFAULT_THEME, parseTheme, schemeOf, type ThemePreference } from './themeChoice';

const KEY = 'keepay.theme';
const listeners = new Set<() => void>();
let preference = DEFAULT_THEME;
/** Đổi mỗi khi màu trên màn hình thực sự phải vẽ lại. */
let signature = '';

/**
 * Tính lại màu theo chế độ của máy. Đổi màu làm các màn vẽ lại từ đầu, nên lúc máy tự chuyển sáng tối
 * thì nơi gọi chờ người dùng về tab chính, để không mất form đang nhập.
 */
export function syncTheme(): void {
  const scheme = schemeOf(preference.mode, Appearance.getColorScheme());
  const next = `${scheme}-${preference.brand}`;
  if (next !== signature) {
    signature = next;
    applyPalette(scheme, preference.brand);
  }
  listeners.forEach((l) => l());
}

function apply(next: ThemePreference): void {
  preference = next;
  // Hộp thoại và bàn phím của hệ điều hành cũng theo lựa chọn trong app.
  if (Platform.OS !== 'web')
    Appearance.setColorScheme(next.mode === 'system' ? 'unspecified' : next.mode);
  syncTheme();
}

export async function loadTheme(): Promise<void> {
  apply(parseTheme(await SecureStore.getItemAsync(KEY).catch(() => null)));
}

export function setTheme(next: ThemePreference): void {
  apply(next);
  // Không lưu được thì lần mở sau về giao diện cũ, không đáng báo lỗi.
  void SecureStore.setItemAsync(KEY, JSON.stringify(next)).catch(() => {});
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useThemePreference = () => useSyncExternalStore(subscribe, () => preference);
export const isDarkTheme = () => signature.startsWith('dark');
export const useThemeSignature = () => useSyncExternalStore(subscribe, () => signature);
