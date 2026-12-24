import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, size, space, themed } from '../theme';
import { AppText } from './AppText';

interface Props {
  label: string;
  selected?: boolean;
  onPress: () => void;
}

/** Chip lọc / lựa chọn nhanh. Đang chọn: nền mực, chữ trắng. */
export function Chip({ label, selected, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={[styles.chip, selected ? styles.on : styles.off]}
    >
      <AppText variant="labelSmall" color={selected ? colors.onInverse : colors.ink}>
        {label}
      </AppText>
    </Pressable>
  );
}

/** Nhiều chip xuống dòng tự động. */
export function ChipGroup({ children }: { children: ReactNode }) {
  return <View style={styles.group}>{children}</View>;
}

const styles = themed(() =>
  StyleSheet.create({
    chip: {
      minHeight: size.touch,
      paddingHorizontal: space.lg,
      borderRadius: radius.full,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
    },
    on: { backgroundColor: colors.inverse, borderColor: colors.inverse },
    off: { backgroundColor: colors.surface, borderColor: colors.disabled },
    group: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  }),
);
