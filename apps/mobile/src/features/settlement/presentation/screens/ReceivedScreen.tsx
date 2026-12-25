import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import type { Expense } from '@/features/expense/domain/entities/Expense';
import { applyGroupOffset } from '@/features/expense/domain/groupOffset';
import type { Balances, GroupDetail } from '@/features/group/domain/entities/Group';
import { everyone } from '@/features/group/domain/membership';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { ProgressBar } from '@/shared/components/ProgressBar';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { Skeleton } from '@/shared/components/Skeleton';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { Tam } from '@/shared/components/Tam';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, radius, space, themed } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { receiptOf } from '../../domain/receipt';

interface Props {
  groupId: string;
  fromUserId: string;
  amount: number;
  expenseId?: string;
}

/** Người nhận vừa xác nhận đã nhận tiền (thiết kế 46): ai trả, còn nợ không, nhóm đã xong chưa. */
export function ReceivedScreen({ groupId, fromUserId, amount, expenseId }: Props) {
  const router = useRouter();
  const [data, setData] = useState<{
    group: GroupDetail;
    balances: Balances;
    expense: Expense | null;
  } | null>(null);
  const load = useAsyncAction();

  const reload = useCallback(
    () =>
      load.run(async () => {
        const [group, balances, expense] = await Promise.all([
          container.group.detail.execute(groupId),
          container.group.balances.execute(groupId),
          expenseId ? container.expense.get.execute(groupId, expenseId) : null,
        ]);
        setData({ group, balances, expense: expense && applyGroupOffset(expense, balances) });
      }),
    [groupId, expenseId, load.run],
  );
  useEffect(() => {
    void reload();
  }, [reload]);

  const receipt = data ? receiptOf(fromUserId, data.balances, data.expense) : null;
  const name =
    (data ? everyone(data.group) : []).find((m) => m.id === fromUserId)?.displayName ?? '…';
  const progress = data?.expense?.progress;

  return (
    <Screen
      brand
      footer={
        <>
          <Button
            variant="accent"
            title="Về nhóm"
            onPress={() => router.dismissTo(`/group/${groupId}`)}
          />
          <Button
            variant="ghostOnBrand"
            title="Về trang chủ"
            onPress={() => router.dismissTo('/')}
          />
        </>
      }
    >
      <View style={styles.head}>
        <Tam mood="paid" size={170} pop />
        <AppText variant="h1" color={colors.onBrand} align="center">
          {receipt?.full ? 'Đã nhận đủ' : 'Đã nhận'} {formatCurrency(amount)}
        </AppText>
        {data ? (
          <AppText variant="body" color={colors.onBrandSoft} align="center">
            từ {name}, {data.expense?.description ?? data.group.name}
          </AppText>
        ) : null}
      </View>
      <ErrorText message={load.error} onRetry={() => reload()} />
      {data && receipt ? (
        <Card style={styles.card}>
          <View style={styles.row}>
            <Avatar id={fromUserId} name={name} size={48} />
            <View style={styles.flex}>
              <AppText variant="title" numberOfLines={1}>
                {name}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {data.group.name}
              </AppText>
            </View>
            <View>
              {receipt.stillOwes === 0 ? (
                <StatusBadge tone="done" label="Hết nợ" />
              ) : (
                <StatusBadge tone="pending" label={`Còn nợ ${formatCurrency(receipt.stillOwes)}`} />
              )}
            </View>
          </View>
          {data.expense && progress && progress.total > 0 ? (
            <>
              <View style={styles.rule} />
              <View style={styles.row}>
                <AppText variant="bodyStrong" style={styles.flex} numberOfLines={1}>
                  {data.expense.description}
                </AppText>
                <AppText variant="captionStrong" color={colors.positive}>
                  {progress.paid}/{progress.total} đã trả
                </AppText>
              </View>
              <View style={styles.row}>
                <ProgressBar value={progress.paid / progress.total} />
              </View>
            </>
          ) : null}
          {receipt.groupSettled ? (
            <View style={styles.settled}>
              <Feather name="check-circle" size={20} color={colors.positive} />
              <View style={styles.flex}>
                <AppText variant="bodyStrong">{data.group.name} đã sòng phẳng</AppText>
                <AppText variant="caption" color={colors.positive}>
                  Không còn ai nợ ai.
                </AppText>
              </View>
            </View>
          ) : null}
        </Card>
      ) : load.error ? null : (
        <Skeleton height={100} onBrand />
      )}
    </Screen>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    head: { alignItems: 'center', gap: space.md, paddingTop: space.xxxl, paddingBottom: space.sm },
    card: { padding: space.screen, gap: space.md },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    flex: { flex: 1 },
    rule: { height: 1, backgroundColor: colors.subtle },
    settled: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      padding: space.lg,
      borderRadius: radius.md,
      backgroundColor: colors.positiveSoft,
    },
  }),
);
