import { StyleSheet, View } from 'react-native';
import { RespondActions } from '@/features/settlement/presentation/components/RespondActions';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { colors, space } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { shortDate } from '@/shared/utils/timeAgo';
import type { ExpenseSettlement, ExpenseSplit } from '../../domain/entities/Expense';

const splitBadge = {
  payer: { label: 'Người trả', tone: 'neutral', icon: 'user' },
  paid: { label: 'Đã trả', tone: 'done' },
  offset: { label: 'Đã bù trừ', tone: 'done' },
  inGroup: { label: 'Trong công nợ', tone: 'neutral' },
  pending: { label: 'Chờ xác nhận', tone: 'pending' },
  unpaid: { label: 'Chưa trả', tone: 'rejected' },
} as const;

interface Props {
  userId: string;
  name: string;
  amount: number;
  status: ExpenseSplit['status'];
  /** Ngày lần trả gần nhất được xác nhận. */
  paidAt?: string;
  /** Các lần chuyển đang chờ TÔI xác nhận; rỗng nếu tôi không phải người nhận. */
  toConfirm: ExpenseSettlement[];
  groupId: string;
  onResponded: () => void;
  /** Có khi tôi là người nhận và người này chưa trả. */
  onRemind?: () => void;
}

/** Một người trong khoản chi: phần phải trả, trạng thái, và nút xác nhận khi họ báo đã chuyển. */
export function ParticipantCard({
  userId,
  name,
  amount,
  status,
  paidAt,
  toConfirm,
  groupId,
  onResponded,
  onRemind,
}: Props) {
  return (
    <Card>
      <View style={styles.row}>
        <Avatar id={userId} name={name} />
        <View style={styles.main}>
          <AppText variant="title" numberOfLines={1}>
            {name}
          </AppText>
          <View style={styles.status}>
            <StatusBadge {...splitBadge[status]} />
            {paidAt ? (
              <AppText variant="caption" color={colors.textSecondary}>
                {shortDate(paidAt)}
              </AppText>
            ) : null}
          </View>
        </View>
        <View style={styles.side}>
          <AppText variant="title">{formatCurrency(amount)}</AppText>
          {onRemind ? (
            <Button compact variant="accent" title="Nhắc khéo" onPress={onRemind} />
          ) : null}
        </View>
      </View>
      {toConfirm.map((s) => (
        <View key={s.id} style={styles.confirm}>
          <AppText variant="caption" color={colors.textSecondary}>
            Báo đã chuyển {formatCurrency(s.amount)} ngày {shortDate(s.createdAt)}
          </AppText>
          <RespondActions
            groupId={groupId}
            settlementId={s.id}
            fromName={name}
            amount={s.amount}
            onDone={onResponded}
          />
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  main: { flex: 1, gap: space.xs },
  side: { alignItems: 'flex-end', gap: space.xs },
  status: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm },
  confirm: { gap: space.sm, marginTop: space.sm },
});
