import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/shared/components/AppText';
import { Card } from '@/shared/components/Card';
import { ProgressBar } from '@/shared/components/ProgressBar';
import { colors, space } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import type { Expense } from '../../domain/entities/Expense';
import { collectedOf } from '../../domain/expenseStats';

/** Đầu màn "Khoản chi của bạn" (thiết kế 48): đã thu lại được bao nhiêu. */
export function PayerSummaryCard({ expense }: { expense: Expense }) {
  const { received, offset, expected, ownShare } = collectedOf(expense);
  return (
    <Card tone="brand" style={styles.card}>
      <View style={styles.row}>
        <Feather name="file-text" size={18} color={colors.onBrandSoft} />
        <AppText
          variant="captionStrong"
          color={colors.onBrandSoft}
          numberOfLines={1}
          style={styles.flex}
        >
          {expense.description}, bạn ứng {formatCurrency(expense.amount)}
        </AppText>
      </View>
      <AppText variant="caption" color={colors.onBrandSoft}>
        Đã nhận
      </AppText>
      <View style={styles.amounts}>
        <AppText variant="amountL" fit color={colors.onBrand}>
          {formatCurrency(received + offset)}
        </AppText>
        <AppText variant="captionStrong" color={colors.onBrandSoft}>
          / {formatCurrency(expected)}
        </AppText>
      </View>
      <View style={styles.row}>
        <ProgressBar onBrand value={expected > 0 ? (received + offset) / expected : 1} />
      </View>
      <AppText variant="captionStrong" color={colors.onBrand}>
        {expense.progress.paid}/{expense.progress.total} người đã trả, phần của bạn{' '}
        {formatCurrency(ownShare)}
      </AppText>
      {offset > 0 ? (
        <AppText variant="caption" color={colors.onBrandSoft}>
          Gồm {formatCurrency(offset)} đã bù trừ
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.screen },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  flex: { flex: 1 },
  amounts: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: space.sm },
});
