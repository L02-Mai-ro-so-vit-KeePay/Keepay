import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, size, space } from '../theme';
import { AppText } from './AppText';

interface Props<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Chọn một trong vài lựa chọn (cách chia tiền, tab trong nhóm). */
export function SegmentedControl<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <View style={styles.track} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[styles.item, on && styles.on]}
          >
            <AppText variant="labelSmall" color={on ? colors.onBrand : colors.ink}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: colors.subtle,
    borderRadius: radius.full,
    padding: space.xs,
  },
  item: {
    flex: 1,
    minHeight: size.touch,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  on: { backgroundColor: colors.ink },
});
