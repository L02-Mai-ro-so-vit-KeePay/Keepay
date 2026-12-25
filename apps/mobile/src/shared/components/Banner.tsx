import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, size, space, themed } from '../theme';
import { AppText } from './AppText';

type Tone = 'info' | 'warning' | 'error' | 'success' | 'offline';

const tones: Record<
  Tone,
  { bg: string; fg: string; icon: ComponentProps<typeof Feather>['name'] }
> = themed(() => ({
  info: { bg: colors.accentSoft, fg: colors.ink, icon: 'info' },
  warning: { bg: colors.accentSoft, fg: colors.ink, icon: 'alert-circle' },
  error: { bg: colors.negativeSoft, fg: colors.negative, icon: 'alert-triangle' },
  success: { bg: colors.positiveSoft, fg: colors.positive, icon: 'check-circle' },
  offline: { bg: colors.inverse, fg: colors.onInverse, icon: 'wifi-off' },
}));

interface Props {
  message: string;
  tone?: Tone;
  actionLabel?: string;
  onAction?: () => void;
  /** Đang chạy hành động: thay chữ bằng vòng xoay. */
  busy?: boolean;
}

/** Thông báo trạng thái hệ thống ngay trong màn hình (lỗi tải, mất mạng, nhắc việc cần làm). */
export function Banner({ message, tone = 'info', actionLabel, onAction, busy }: Props) {
  const t = tones[tone];
  return (
    <View style={[styles.box, { backgroundColor: t.bg }]} accessibilityRole="alert">
      <Feather name={t.icon} size={18} color={t.fg} />
      <AppText variant="caption" color={t.fg} style={styles.text}>
        {message}
      </AppText>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          disabled={busy}
          accessibilityLabel={actionLabel}
          accessibilityState={{ busy: !!busy, disabled: !!busy }}
          hitSlop={space.md}
          accessibilityRole="button"
          style={({ pressed }) => [styles.actionBox, pressed && { opacity: 0.6 }]}
        >
          {busy ? (
            <ActivityIndicator color={t.fg} />
          ) : (
            <AppText variant="captionStrong" color={t.fg} style={styles.action}>
              {actionLabel}
            </AppText>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: size.touch + space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.sm,
  },
  text: { flex: 1 },
  actionBox: { minHeight: size.touch, justifyContent: 'center' },
  action: { textDecorationLine: 'underline' },
});
