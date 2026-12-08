import { Feather } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, space } from '../theme';
import { AppText } from './AppText';

type Listener = (message: string | null) => void;
const listeners = new Set<Listener>();
let hideTimer: ReturnType<typeof setTimeout> | undefined;

/** Thông báo ngắn sau một hành động ("Đã sao chép", "Đã ghi khoản chi"). Tự ẩn sau 2,5 giây. */
export function showToast(message: string): void {
  if (hideTimer) clearTimeout(hideTimer);
  listeners.forEach((l) => l(message));
  hideTimer = setTimeout(() => listeners.forEach((l) => l(null)), 2500);
}

/** Đặt một lần ở layout gốc. */
export function ToastHost() {
  const [message, setMessage] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    listeners.add(setMessage);
    return () => {
      listeners.delete(setMessage);
    };
  }, []);
  if (!message) return null;
  return (
    <View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[styles.toast, { top: insets.top + space.sm }]}
    >
      <Feather name="check-circle" size={18} color={colors.accent} />
      <AppText variant="captionStrong" color={colors.onBrand}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.ink,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.full,
    ...shadow.floating,
  },
});
