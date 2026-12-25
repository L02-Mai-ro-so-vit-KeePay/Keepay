import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { colors, radius, size, themed } from '../theme';

interface Props {
  children: ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  tone?: 'surface' | 'subtle' | 'accent' | 'brand';
  disabled?: boolean;
  loading?: boolean;
}

const bg = themed(() => ({
  surface: colors.surface,
  subtle: colors.subtle,
  accent: colors.accent,
  brand: colors.brand,
}));

/** Nút icon 44×44 – đạt chuẩn vùng chạm tối thiểu. */
export function IconButton({
  children,
  onPress,
  accessibilityLabel,
  tone = 'surface',
  disabled,
  loading,
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      disabled={disabled || loading}
      hitSlop={4}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: bg[tone] },
        (pressed || disabled) && { opacity: 0.6 },
      ]}
    >
      {loading ? <ActivityIndicator color={colors.brandText} /> : children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: size.touch,
    height: size.touch,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
