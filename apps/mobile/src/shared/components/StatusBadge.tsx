import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, space, themed } from '../theme';
import { AppText } from './AppText';

export type BadgeTone = 'pending' | 'done' | 'rejected' | 'neutral';

const tones: Record<
  BadgeTone,
  { bg: string; fg: string; icon: ComponentProps<typeof Feather>['name'] }
> = themed(() => ({
  pending: { bg: colors.accentSoft, fg: colors.ink, icon: 'clock' },
  done: { bg: colors.positiveSoft, fg: colors.positive, icon: 'check' },
  rejected: { bg: colors.negativeSoft, fg: colors.negative, icon: 'x' },
  neutral: { bg: colors.subtle, fg: colors.textSecondary, icon: 'users' },
}));

interface Props {
  label: string;
  tone: BadgeTone;
  /** Thay icon mặc định của tone, cho nhãn thông tin không phải trạng thái. */
  icon?: ComponentProps<typeof Feather>['name'];
}

/** Trạng thái giao dịch luôn có icon + chữ, không chỉ dựa vào màu. */
export function StatusBadge({ label, tone, icon }: Props) {
  const t = tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      <Feather name={icon ?? t.icon} size={14} color={t.fg} />
      {/* Đổi key để Android đo lại chữ khi nhãn đổi, không thì chữ cuối bị cắt. */}
      <AppText key={label} variant="captionStrong" color={t.fg}>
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
