import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, size, space } from '../theme';
import { AppText } from './AppText';

/**
 * primary: hành động chính · accent: trên nền xanh · action: tạo mới / trả tiền ·
 * secondary: phụ có viền · soft: phụ nền xanh nhạt · ghost: chỉ chữ.
 */
export type ButtonVariant = 'primary' | 'accent' | 'action' | 'secondary' | 'soft' | 'ghost';

const palette: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.brand, fg: colors.onBrand },
  accent: { bg: colors.accent, fg: colors.ink },
  action: { bg: colors.action, fg: colors.ink },
  secondary: { bg: colors.surface, fg: colors.ink, border: colors.disabled },
  soft: { bg: colors.positiveSoft, fg: colors.brand },
  ghost: { bg: 'transparent', fg: colors.brand },
};

interface Props {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: ComponentProps<typeof Feather>['name'];
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  compact,
}: Props) {
  const p = palette[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.base,
        compact && styles.compact,
        { backgroundColor: disabled ? colors.disabled : p.bg },
        p.border ? { borderWidth: 1, borderColor: p.border } : null,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.row}>
        {loading ? (
          <ActivityIndicator color={p.fg} />
        ) : icon ? (
          <Feather name={icon} size={20} color={disabled ? colors.textSecondary : p.fg} />
        ) : null}
        <AppText
          variant={compact ? 'captionStrong' : 'button'}
          color={disabled ? colors.textSecondary : p.fg}
        >
          {title}
        </AppText>
      </View>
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
