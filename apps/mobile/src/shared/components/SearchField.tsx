import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { colors, radius, size, space, type, themed } from '../theme';

interface Props {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
}

/** Ô tìm kiếm bo tròn, có nút xoá nhanh khi đã gõ. */
export function SearchField({ value, onChangeText, placeholder }: Props) {
  return (
    <View style={styles.box}>
      <Feather name="search" size={20} color={colors.textSecondary} />
      <TextInput
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        autoCorrect={false}
        returnKeyType="search"
        style={styles.input}
      />
      {value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Xoá nội dung tìm kiếm"
          hitSlop={12}
          onPress={() => onChangeText('')}
        >
          <Feather name="x" size={20} color={colors.textSecondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    box: {
      minHeight: size.control,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.disabled,
      backgroundColor: colors.surface,
      paddingHorizontal: space.screen,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    input: { flex: 1, color: colors.ink, ...type.body, paddingVertical: space.md },
  }),
);
