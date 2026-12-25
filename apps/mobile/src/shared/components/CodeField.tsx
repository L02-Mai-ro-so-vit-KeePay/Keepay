import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { colors, radius, size, space, themed } from '../theme';
import { AppText } from './AppText';

const LENGTH = 6;

type Props = Pick<TextInputProps, 'onSubmitEditing'> & {
  value: string;
  onChangeText: (code: string) => void;
};

/**
 * Ô nhập mã 6 số gửi qua email, mỗi số một ô. Chỉ có một TextInput trong suốt phủ lên sáu ô, để dán cả mã
 * và gợi ý mã của bàn phím vẫn hoạt động.
 */
export function CodeField({ value, onChangeText, onSubmitEditing }: Props) {
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, LENGTH - 1);
  return (
    <View style={styles.wrap}>
      <AppText variant="captionStrong" color={colors.textSecondary}>
        Mã 6 số
      </AppText>
      <View>
        <View
          style={styles.cells}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {Array.from({ length: LENGTH }, (_, i) => (
            <View
              key={i}
              style={[
                styles.cell,
                !!value[i] && styles.filled,
                focused && i === active && styles.active,
              ]}
            >
              <AppText variant="h2" maxFontSizeMultiplier={1.2}>
                {value[i] ?? ''}
              </AppText>
            </View>
          ))}
        </View>
        <TextInput
          accessibilityLabel="Mã 6 số"
          value={value}
          onChangeText={(text) => onChangeText(text.replace(/\D/g, '').slice(0, LENGTH))}
          onSubmitEditing={onSubmitEditing}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          autoFocus
          caretHidden
          style={styles.input}
        />
      </View>
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    wrap: { gap: space.sm },
    cells: { flexDirection: 'row', gap: space.sm },
    cell: {
      flex: 1,
      height: size.control,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.disabled,
      backgroundColor: colors.surface,
    },
    filled: { borderColor: colors.brandText },
    active: { borderWidth: 2, borderColor: colors.brandText },
    // Chữ rất nhỏ để chạm vào đâu con trỏ cũng về cuối mã. Không đặt opacity 0 vì iOS sẽ bỏ qua cú chạm.
    input: { ...StyleSheet.absoluteFill, color: 'transparent', fontSize: 1, opacity: 0.02 },
  }),
);
