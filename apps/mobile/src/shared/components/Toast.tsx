import { Feather } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hapticLight } from '../motion/haptics';
import { duration, easeOut, useReduceMotion } from '../motion/motion';
import { colors, radius, shadow, space } from '../theme';
import { AppText } from './AppText';

type Listener = (message: string | null) => void;
const listeners = new Set<Listener>();
let hideTimer: ReturnType<typeof setTimeout> | undefined;

/** Thông báo ngắn sau một hành động ("Đã sao chép", "Đã ghi khoản chi"). Tự ẩn sau 2,5 giây. */
export function showToast(message: string): void {
  if (hideTimer) clearTimeout(hideTimer);
  hapticLight();
  listeners.forEach((l) => l(message));
  hideTimer = setTimeout(() => listeners.forEach((l) => l(null)), 2500);
}

/** Đặt một lần ở layout gốc. */
export function ToastHost() {
  const [message, setMessage] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const shown = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const onMessage: Listener = (next) => {
      if (next) {
        setMessage(next);
        shown.setValue(0);
      }
      Animated.timing(shown, {
        toValue: next ? 1 : 0,
        duration: duration.base,
        easing: easeOut,
        useNativeDriver: true,
      }).start(({ finished }) => {
        // Chỉ gỡ khỏi cây sau khi trượt ra xong; toast mới chen vào giữa chừng thì giữ lại.
        if (!next && finished) setMessage(null);
      });
    };
    listeners.add(onMessage);
    return () => {
      listeners.delete(onMessage);
    };
  }, [shown]);

  if (!message) return null;
  const slide = shown.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] });
  const pop = shown.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[
        styles.toast,
        { top: insets.top + space.sm, opacity: shown },
        reduce ? null : { transform: [{ translateY: slide }] },
      ]}
    >
      <Animated.View style={reduce ? null : { transform: [{ scale: pop }] }}>
        <Feather name="check-circle" size={18} color={colors.accent} />
      </Animated.View>
      <AppText variant="captionStrong" color={colors.onBrand}>
        {message}
      </AppText>
    </Animated.View>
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
