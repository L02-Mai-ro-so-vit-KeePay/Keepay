import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space } from '../theme';
import { formatSignedCurrency } from '../utils/formatCurrency';
import { AppText } from './AppText';

interface Props {
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: string;
  /** Số tiền có dấu: dương = nhận về (xanh), âm = cần trả (cam đậm). */
  amount?: number;
  /** Chữ phụ dưới số tiền, để không phụ thuộc màu ("Nhận về" / "Cần trả"). */
  amountCaption?: string;
  trailing?: ReactNode;
  onPress?: () => void;
}

/** Dòng danh sách nhóm/giao dịch. */
export function ListRow({
  leading,
  title,
  subtitle,
  amount,
  amountCaption,
  trailing,
  onPress,
}: Props) {
  const amountColor =
    amount === undefined || amount === 0
      ? colors.ink
      : amount > 0
        ? colors.positive
        : colors.negative;
  const body = (
    <View style={styles.row}>
      {leading}
      <View style={styles.main}>
        {typeof title === 'string' ? (
          <AppText variant="title" numberOfLines={2}>
            {title}
          </AppText>
        ) : (
          title
        )}
        {subtitle ? (
          <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {amount !== undefined ? (
        <View style={styles.amount}>
          <AppText variant="title" color={amountColor} maxFontSizeMultiplier={1.3}>
            {formatSignedCurrency(amount)}
          </AppText>
          {amountCaption ? (
            <AppText variant="caption" color={colors.textSecondary}>
              {amountCaption}
            </AppText>
          ) : null}
        </View>
      ) : null}
      {trailing}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => pressed && { opacity: 0.7 }}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  main: { flex: 1, gap: 2 },
  amount: { alignItems: 'flex-end', gap: 2 },
});
