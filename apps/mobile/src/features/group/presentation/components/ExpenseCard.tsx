import { StyleSheet, View } from 'react-native';
import type { Expense } from '@/features/expense/domain/entities/Expense';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Card } from '@/shared/components/Card';
import { ProgressBar } from '@/shared/components/ProgressBar';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { colors, space } from '@/shared/theme';
import { formatCurrency, formatSignedCurrency } from '@/shared/utils/formatCurrency';
import { shortDate } from '@/shared/utils/timeAgo';
import { viewExpense } from '../../domain/expenseView';

interface Props {
  expense: Expense;
  meId: string;
  payerName: string;
  onPress: () => void;
}

export function ExpenseCard({ expense: e, meId, payerName, onPress }: Props) {
  const v = viewExpense(e, meId);
  const payer = e.paidById === meId ? 'Bạn' : payerName;
  return (
    <Card
      tone={v.needsMyPayment ? 'negative' : 'surface'}
      onPress={onPress}
      accessibilityLabel={`${e.description}, ${formatCurrency(e.amount)}, ${v.badge.label}`}
    >
      <View style={styles.top}>
        <Avatar id={e.paidById} name={payerName} />
        <View style={styles.flex}>
          <AppText variant="bodyStrong" numberOfLines={1}>
            {e.description}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {payer} trả ngày {shortDate(e.createdAt)}
          </AppText>
        </View>
        <View style={styles.right}>
          <AppText variant="bodyStrong">{formatCurrency(e.amount)}</AppText>
          {v.myDelta !== null ? (
            <AppText
              variant="captionStrong"
              color={v.myDelta >= 0 ? colors.positive : colors.negative}
            >
              {formatSignedCurrency(v.myDelta)}
            </AppText>
          ) : v.settledShare !== null ? (
            <AppText variant="caption" color={colors.textSecondary}>
              Phần bạn {formatCurrency(v.settledShare)}
            </AppText>
          ) : null}
        </View>
      </View>
      <View style={styles.bottom}>
        <ProgressBar value={v.ratio} />
        <StatusBadge label={v.badge.label} tone={v.badge.tone} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
  right: { alignItems: 'flex-end' },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.md },
});
