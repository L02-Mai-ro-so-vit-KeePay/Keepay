import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../theme';
import { AppText } from './AppText';

type Tone = 'info' | 'warning' | 'error' | 'success' | 'offline';

const tones: Record<
  Tone,
  { bg: string; fg: string; icon: ComponentProps<typeof Feather>['name'] }
> = {
  info: { bg: colors.accentSoft, fg: colors.ink, icon: 'info' },
  warning: { bg: colors.accentSoft, fg: colors.ink, icon: 'alert-circle' },
  error: { bg: colors.negativeSoft, fg: colors.negative, icon: 'alert-triangle' },
  success: { bg: colors.positiveSoft, fg: colors.brand, icon: 'check-circle' },
  offline: { bg: colors.ink, fg: colors.onBrand, icon: 'wifi-off' },
};

interface Props {
  message: string;
  tone?: Tone;
  actionLabel?: string;
  onAction?: () => void;
}

/** Thông báo trạng thái hệ thống ngay trong màn hình (lỗi tải, mất mạng, nhắc việc cần làm). */
export function Banner({ message, tone = 'info', actionLabel, onAction }: Props) {
  const t = tones[tone];
  return (
    <View style={[styles.box, { backgroundColor: t.bg }]} accessibilityRole="alert">
      <Feather name={t.icon} size={18} color={t.fg} />
      <AppText variant="caption" color={t.fg} style={styles.text}>
        {message}
      </AppText>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={12} accessibilityRole="button">
          <AppText variant="captionStrong" color={t.fg} style={styles.action}>
            {actionLabel}
          </AppText>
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
    padding: space.md,
    borderRadius: radius.sm,
  },
  text: { flex: 1 },
  action: { textDecorationLine: 'underline' },
});
