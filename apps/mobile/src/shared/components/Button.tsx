import { Feather } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Animated, Pressable, StyleSheet, View } from 'react-native';
import { usePressScale } from '../motion/motion';
import { colors, radius, size, space, themed } from '../theme';
import { AppText } from './AppText';

/**
 * primary: hành động chính · accent: trên nền xanh · action: tạo mới / trả tiền ·
 * dark: xác nhận trong thẻ · secondary: phụ có viền · soft: phụ nền xanh nhạt ·
 * ghost: chỉ chữ · ghostOnBrand: chỉ chữ trên nền xanh · danger: chỉ chữ, cho đăng xuất / xoá.
 */
export type ButtonVariant =
  | 'primary'
  | 'accent'
  | 'action'
  | 'dark'
  | 'secondary'
  | 'soft'
  | 'ghost'
  | 'ghostOnBrand'
  | 'danger';

const palette: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = themed(() => ({
  primary: { bg: colors.brand, fg: colors.onBrand },
  accent: { bg: colors.accent, fg: colors.onAccent },
  action: { bg: colors.action, fg: colors.onAccent },
  dark: { bg: colors.inverse, fg: colors.onInverse },
  secondary: { bg: colors.surface, fg: colors.ink, border: colors.disabled },
  soft: { bg: colors.positiveSoft, fg: colors.brandText },
  ghost: { bg: 'transparent', fg: colors.brandText },
  ghostOnBrand: { bg: 'transparent', fg: colors.onBrand },
  danger: { bg: 'transparent', fg: colors.negative },
}));

interface Props {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: ComponentProps<typeof Feather>['name'];
  /** Hình thay cho icon, ví dụ logo ngân hàng. */
  leading?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  leading,
  loading,
  disabled,
  compact,
}: Props) {
  const p = palette[variant];
  const inactive = disabled || loading;
  const press = usePressScale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      disabled={inactive}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Animated.View
        style={[
          styles.base,
          compact && styles.compact,
          { backgroundColor: disabled ? colors.disabled : p.bg },
          p.border ? { borderWidth: 1, borderColor: p.border } : null,
          { transform: [{ scale: press.scale }] },
        ]}
      >
        <View style={styles.row}>
          {loading ? (
            <ActivityIndicator color={p.fg} />
          ) : icon ? (
            <Feather name={icon} size={20} color={disabled ? colors.textSecondary : p.fg} />
          ) : (
            leading
          )}
          <AppText
            variant={compact ? 'captionStrong' : 'button'}
            color={disabled ? colors.textSecondary : p.fg}
            maxFontSizeMultiplier={1.3}
          >
            {title}
          </AppText>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: size.control,
    borderRadius: radius.full,
    paddingHorizontal: space.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: { minHeight: size.touch, paddingHorizontal: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  pressed: { opacity: 0.85 },
});
