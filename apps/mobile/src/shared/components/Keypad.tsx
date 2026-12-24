import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, space, themed } from '../theme';
import { AMOUNT_KEYS, applyAmountKey, MAX_AMOUNT } from '../utils/amountInput';
import { formatCurrency } from '../utils/formatCurrency';
import { AppText } from './AppText';
import { showToast } from './Toast';

/** Bàn phím số tuỳ biến cho nhập tiền, có phím "000" để nhập nhanh. */
export function Keypad({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <View style={styles.grid}>
      {AMOUNT_KEYS.map((k) => (
        <Pressable
          key={k}
          accessibilityRole="button"
          accessibilityLabel={k === 'del' ? 'Xoá' : k}
          onPress={() => {
            const next = applyAmountKey(value, k);
            if (next === value && k !== 'del' && value > 0)
              showToast(`Tối đa ${formatCurrency(MAX_AMOUNT)}`, 'error');
            onChange(next);
          }}
          style={({ pressed }) => [styles.key, pressed && styles.pressed]}
        >
          {k === 'del' ? (
            <Feather name="delete" size={24} color={colors.ink} />
          ) : (
            <AppText variant="h3">{k}</AppText>
          )}
        </Pressable>
      ))}
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.sm, columnGap: space.sm },
    key: {
      width: '31.5%',
      height: 56,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: { backgroundColor: colors.subtle },
  }),
);
