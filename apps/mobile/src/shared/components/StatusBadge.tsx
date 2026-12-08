import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../theme';
import { AppText } from './AppText';

export type BadgeTone = 'pending' | 'done' | 'rejected' | 'neutral';

const tones: Record<
  BadgeTone,
  { bg: string; fg: string; icon: ComponentProps<typeof Feather>['name'] }
> = {
  pending: { bg: colors.accentSoft, fg: colors.ink, icon: 'clock' },
  done: { bg: colors.positiveSoft, fg: colors.brand, icon: 'check' },
  rejected: { bg: colors.negativeSoft, fg: colors.negative, icon: 'x' },
  neutral: { bg: colors.subtle, fg: colors.textSecondary, icon: 'bell' },
};

/** Trạng thái giao dịch luôn có icon + chữ, không chỉ dựa vào màu. */
export function StatusBadge({ label, tone }: { label: string; tone: BadgeTone }) {
  const t = tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      <Feather name={t.icon} size={14} color={t.fg} />
      <AppText variant="captionStrong" color={t.fg}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.xs,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.full,
  },
});
