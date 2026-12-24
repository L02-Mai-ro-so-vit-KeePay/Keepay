import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { colors, radius, size, space, type, themed } from '../theme';
import { AppText } from './AppText';

interface Props extends TextInputProps {
  label: string;
  error?: string | null;
}

/** Ô nhập 56px, nhãn luôn hiển thị phía trên (không dùng placeholder thay nhãn). */
export function TextField({
  label,
  error,
  editable = true,
  style,
  onFocus,
  onBlur,
  secureTextEntry,
  ...rest
}: Props) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const borderColor = error ? colors.action : focused ? colors.brandText : colors.disabled;
  return (
    <View style={styles.wrap}>
      <AppText variant="captionStrong" color={colors.textSecondary}>
        {label}
      </AppText>
      <View
        style={[
          styles.box,
          { borderColor, borderWidth: focused || error ? 2 : 1 },
          !editable && styles.disabled,
        ]}
      >
        <TextInput
          accessibilityLabel={label}
          editable={editable}
          placeholderTextColor={colors.textSecondary}
          secureTextEntry={secureTextEntry && !revealed}
          // Chữ gợi ý mảnh hơn chữ đã gõ để không tưởng là ô đã điền.
          style={[styles.input, rest.value === '' && type.body, style]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            hitSlop={space.md}
            onPress={() => setRevealed((v) => !v)}
          >
            <Feather name={revealed ? 'eye-off' : 'eye'} size={20} color={colors.textSecondary} />
          </Pressable>
        ) : null}
        {error ? <Feather name="alert-triangle" size={20} color={colors.action} /> : null}
      </View>
      {error ? (
        <AppText variant="captionStrong" color={colors.negative}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    wrap: { gap: space.sm },
    box: {
      minHeight: size.control,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      paddingHorizontal: space.lg,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    disabled: { backgroundColor: colors.subtle, borderWidth: 0 },
    input: { flex: 1, color: colors.ink, ...type.bodyStrong, paddingVertical: space.md },
  }),
);
