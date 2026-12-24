import { StyleSheet, View } from 'react-native';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Card } from '@/shared/components/Card';
import { StatusBadge, type BadgeTone } from '@/shared/components/StatusBadge';
import { colors, radius, space, themed } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { shortDate } from '@/shared/utils/timeAgo';
import type { Expense } from '../../domain/entities/Expense';
import { isEvenSplit } from '../../domain/expenseStats';

interface Props {
  expense: Expense;
  payerName: string;
  caption: string;
  amount: number;
  /** Còn phải trả: thẻ chuyển sang tông cam. */
  due: boolean;
  badge?: { label: string; tone: BadgeTone };
}

/** Đầu màn "Khoản chi cần trả" (thiết kế 49), dùng chung cho người chỉ xem. */
export function DebtorSummaryCard({ expense, payerName, caption, amount, due, badge }: Props) {
  return (
    <Card
      tone={due ? 'negative' : 'positive'}
      style={due ? { ...styles.card, ...styles.due } : styles.card}
    >
      <View style={styles.top}>
        <View style={styles.avatarRing}>
          <Avatar id={expense.paidById} name={payerName} />
        </View>
        <View style={styles.flex}>
          <AppText variant="captionStrong" color={due ? colors.negative : colors.positive}>
            {payerName} trả ngày {shortDate(expense.createdAt)}
          </AppText>
          <AppText variant="title">{expense.description}</AppText>
        </View>
      </View>
      <AppText variant="caption" color={due ? colors.negative : colors.textSecondary}>
        {caption}
      </AppText>
      <AppText variant="amountL" fit color={due ? colors.negative : colors.ink}>
        {formatCurrency(amount)}
      </AppText>
      <View style={styles.badges}>
        {badge ? <StatusBadge {...badge} /> : null}
        <StatusBadge
          tone="neutral"
          icon="users"
          label={`${isEvenSplit(expense) ? 'Chia đều' : 'Chia riêng'} ${expense.splits.length} người`}
        />
        <StatusBadge
          tone="neutral"
          icon="file-text"
          label={`Tổng ${formatCurrency(expense.amount)}`}
        />
      </View>
    </Card>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    card: { padding: space.screen },
    due: { borderWidth: 2, borderColor: colors.action },
    top: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    // Màu avatar theo id có thể trùng màu nền thẻ, viền trắng giữ nó tách ra.
    avatarRing: { borderWidth: 2, borderColor: colors.surface, borderRadius: radius.full },
    flex: { flex: 1 },
    badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  }),
);
