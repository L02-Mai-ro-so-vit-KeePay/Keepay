import { findBank, type Bank } from '@keepay/shared';
import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '../components/AppText';
import { colors, radius, size, space, themed } from '../theme';
import { BankLogo } from './BankLogo';
import { BankPickerSheet } from './BankPickerSheet';

interface Props {
  banks: readonly Bank[];
  value: string;
  onChange: (bin: string) => void;
}

/** Ô chọn ngân hàng: bấm vào mở bảng có tìm kiếm. */
export function BankSelect({ banks, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const picked = value ? findBank(value) : undefined;
  const label = picked?.name ?? (value ? `Ngân hàng ${value}` : 'Chọn ngân hàng');
  return (
    <View style={styles.wrap}>
      <AppText variant="captionStrong" color={colors.textSecondary}>
        Ngân hàng
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Ngân hàng: ${label}`}
        onPress={() => setOpen(true)}
        style={styles.box}
      >
        {value ? <BankLogo bin={value} size={32} /> : null}
        <AppText
          variant="bodyStrong"
          color={value ? colors.ink : colors.textSecondary}
          numberOfLines={1}
          style={styles.label}
        >
          {label}
        </AppText>
        <Feather name="chevron-down" size={20} color={colors.textSecondary} />
      </Pressable>
      <BankPickerSheet
        visible={open}
        banks={banks}
        value={value}
        onClose={() => setOpen(false)}
        onPick={(bin) => {
          setOpen(false);
          onChange(bin);
        }}
      />
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    wrap: { gap: space.sm },
    box: {
      minHeight: size.control,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.disabled,
      backgroundColor: colors.surface,
      paddingHorizontal: space.lg,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
    },
    label: { flex: 1 },
  }),
);
