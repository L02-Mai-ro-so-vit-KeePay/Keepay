import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { colors, radius, shadow, space } from '../theme';

interface Props {
  children: ReactNode;
  onPress?: () => void;
  tone?: 'surface' | 'positive' | 'accent' | 'negative' | 'brand';
  style?: ViewStyle;
  accessibilityLabel?: string;
}

const bg = {
  surface: colors.surface,
  positive: colors.positiveSoft,
  accent: colors.accentSoft,
  negative: colors.negativeSoft,
  brand: colors.brand,
};

/** Thẻ nội dung bo 24. Có onPress thì cả thẻ là một vùng chạm. */
export function Card({ children, onPress, tone = 'surface', style, accessibilityLabel }: Props) {
  const base = [
    styles.card,
    { backgroundColor: bg[tone] },
    tone === 'surface' && shadow.card,
    style,
  ];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [...base, pressed && { opacity: 0.85 }]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: space.lg, gap: space.sm },
});
