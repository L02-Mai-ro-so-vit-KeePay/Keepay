import { StyleSheet, View } from 'react-native';
import { AppText } from '@/shared/components/AppText';
import { colors, radius, space, themed } from '@/shared/theme';

const palette = themed(() => [
  colors.accent,
  colors.action,
  colors.brandText,
  colors.ink,
  colors.avatarLilac,
  colors.avatarSky,
  colors.negative,
]);

interface Props {
  /** Không đặt tên là `value`: plugin Babel của Reanimated tưởng `p.value` trong style là shared value và làm văng app. */
  parts: { id: string; name: string; weight: number }[];
}

/** Thanh tỉ lệ: mỗi người một màu, dài theo phần phải gánh, kèm chú thích tên. */
export function SplitBar({ parts }: Props) {
  const colored = parts.map((p, i) => ({ ...p, color: palette[i % palette.length]! }));
  const active = colored.filter((p) => p.weight > 0);
  return (
    <View style={styles.wrap}>
      <View style={styles.bar} importantForAccessibility="no-hide-descendants">
        {active.map((p) => (
          <View key={p.id} style={{ flex: p.weight, backgroundColor: p.color }} />
        ))}
      </View>
      <View style={styles.legend}>
        {active.map((p) => (
          <View key={p.id} style={styles.item}>
            <View style={[styles.dot, { backgroundColor: p.color }]} />
            <AppText variant="caption" color={colors.textSecondary}>
              {p.name}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    wrap: { gap: space.sm },
    bar: {
      flexDirection: 'row',
      gap: 3,
      height: 14,
      borderRadius: radius.full,
      overflow: 'hidden',
      backgroundColor: colors.subtle,
    },
    legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md, rowGap: space.xs },
    item: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
    dot: { width: 10, height: 10, borderRadius: radius.full },
  }),
);
