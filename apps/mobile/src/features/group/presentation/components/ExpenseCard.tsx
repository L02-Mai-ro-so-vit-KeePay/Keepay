import { StyleSheet, View } from 'react-native';
import type { Expense } from '@/features/expense/domain/entities/Expense';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Card } from '@/shared/components/Card';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { colors, radius, space } from '@/shared/theme';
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
            {payer} trả · {shortDate(e.createdAt)}
          </AppText>
        </View>
        <View style={styles.right}>
          <AppText variant="bodyStrong">{formatCurrency(e.amount)}</AppText>
          {v.myDelta !== null ? (
            <AppText
              variant="captionStrong"
              color={v.myDelta >= 0 ? colors.brand : colors.negative}
            >
              {formatSignedCurrency(v.myDelta)}
            </AppText>
          ) : null}
        </View>
      </View>
      <View style={styles.bottom}>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.round(v.ratio * 100)}%` }]} />
        </View>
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
  track: { flex: 1, height: 6, borderRadius: radius.full, backgroundColor: colors.subtle },
  fill: { height: 6, borderRadius: radius.full, backgroundColor: colors.brand },
});
