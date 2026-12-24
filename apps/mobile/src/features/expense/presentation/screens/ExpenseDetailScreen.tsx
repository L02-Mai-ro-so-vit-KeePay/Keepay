import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { useAppSelector } from '@/core/store/hooks';
import type { GroupMember } from '@/features/group/domain/entities/Group';
import type { PaymentQr } from '@/features/settlement/domain/entities/PaymentQr';
import { BankInfoCard } from '@/features/settlement/presentation/components/BankInfoCard';
import { ReportPaidSheet } from '@/features/settlement/presentation/components/ReportPaidSheet';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { SkeletonList } from '@/shared/components/Skeleton';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, radius, space } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { shortDate } from '@/shared/utils/timeAgo';
import type { Expense } from '../../domain/entities/Expense';
import { roleIn } from '../../domain/expenseRole';
import { applyGroupOffset, owedInGroup } from '../../domain/groupOffset';

const splitBadge = {
  payer: { label: 'Người trả', tone: 'neutral' },
  paid: { label: 'Đã trả', tone: 'done' },
  offset: { label: 'Đã bù trừ', tone: 'done' },
  pending: { label: 'Chờ xác nhận', tone: 'pending' },
  unpaid: { label: 'Chưa trả', tone: 'rejected' },
} as const;

interface Props {
  groupId: string;
  expenseId: string;
}

/** Chi tiết khoản chi: người nợ thấy cách trả (thiết kế 49), người trả hộ theo dõi và xác nhận (48). */
export function ExpenseDetailScreen({ groupId, expenseId }: Props) {
  const router = useRouter();
  const meId = useAppSelector((s) => s.auth.user?.id) ?? '';
  const [expense, setExpense] = useState<Expense | null>(null);
  const [owed, setOwed] = useState(0);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [recipient, setRecipient] = useState<PaymentQr['recipient'] | null>(null);
  const [bankMissing, setBankMissing] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [billOpen, setBillOpen] = useState(false);
  const load = useAsyncAction();
  const act = useAsyncAction();

  const refresh = useCallback(
    () =>
      load.run(async () => {
        const [raw, g, balances] = await Promise.all([
          container.expense.get.execute(groupId, expenseId),
          container.group.detail.execute(groupId),
          container.group.balances.execute(groupId),
        ]);
        const e = applyGroupOffset(raw, balances);
        const myOwed = owedInGroup(balances, meId);
        setExpense(e);
        setOwed(myOwed);
        setMembers(g.members);
        const role = roleIn(e, meId, myOwed);
        if (role.kind !== 'debtor' || role.remaining === 0) return;
        // Lấy thông tin ngân hàng của người trả hộ qua API QR; lỗi = họ chưa thêm tài khoản.
        try {
          const qr = await container.settlement.paymentQr.execute(groupId, {
            toUserId: e.paidById,
            amount: role.remaining,
          });
          setRecipient(qr.recipient);
          setBankMissing(false);
        } catch {
          setBankMissing(true);
        }
      }),
    [groupId, expenseId, meId, load.run],
  );

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const nameOf = (id: string) =>
    id === meId ? 'Bạn' : (members.find((m) => m.id === id)?.displayName ?? '…');

  if (!expense)
    return (
      <Screen header={<TopBar title="Khoản chi" />}>
        {load.loading ? <SkeletonList /> : <ErrorText message={load.error} />}
      </Screen>
    );

  const role = roleIn(expense, meId, owed);
  const payerName = nameOf(expense.paidById);
  const myStatus = expense.splits.find((s) => s.userId === meId)?.status;

  const report = async (amount: number) => {
    const ok = await act.run(() =>
      container.settlement.record.execute(groupId, {
        fromUserId: meId,
        toUserId: expense.paidById,
        amount,
        expenseId,
      }),
    );
    if (ok) {
      setReportOpen(false);
      void refresh();
    }
  };
  const respond = async (settlementId: string, action: 'confirm' | 'reject') => {
    if (await act.run(() => container.settlement.respond.execute(groupId, settlementId, action)))
      void refresh();
  };

  const footer =
    role.kind === 'debtor' && role.remaining > 0 ? (
      <>
        <Button
          variant="action"
          icon="maximize"
          title={`Trả ${formatCurrency(role.remaining)} ngay`}
          disabled={bankMissing}
          onPress={() =>
            router.push(
              `/group/${groupId}/settle?toUserId=${expense.paidById}&amount=${role.remaining}&expenseId=${expenseId}`,
            )
          }
        />
        <Button variant="secondary" title="Tôi đã chuyển" onPress={() => setReportOpen(true)} />
      </>
    ) : undefined;

  return (
    <Screen
      header={<TopBar title={expense.description} />}
      footer={footer}
      refreshing={load.loading}
      onRefresh={() => void refresh()}
    >
      <Card tone={role.kind === 'debtor' && role.remaining > 0 ? 'negative' : 'positive'}>
        <AppText variant="caption" color={colors.textSecondary}>
          {role.kind === 'debtor'
            ? role.remaining > 0
              ? `Bạn cần trả ${payerName}`
              : role.pending > 0
                ? `Đang chờ ${payerName} xác nhận`
                : myStatus === 'pending'
                  ? 'Đang chờ xác nhận trong công nợ nhóm'
                  : myStatus === 'offset'
                    ? 'Đã bù trừ trong công nợ nhóm'
                    : 'Bạn đã trả xong'
            : `${payerName} đã trả · ${shortDate(expense.createdAt)}`}
        </AppText>
        <AppText variant="amountL">
          {formatCurrency(role.kind === 'debtor' ? role.remaining || role.share : expense.amount)}
        </AppText>
        <AppText variant="caption" color={colors.textSecondary}>
          Tổng {formatCurrency(expense.amount)} · {expense.progress.paid}/{expense.progress.total}{' '}
          người đã trả
        </AppText>
      </Card>

      <ErrorText message={load.error ?? act.error} />

      {expense.billImageUrl ? (
        <Card
          onPress={() => setBillOpen(true)}
          accessibilityLabel={`Xem bill ${payerName} đính kèm`}
        >
          <View style={styles.billRow}>
            <Image source={{ uri: expense.billImageUrl }} style={styles.billThumb} />
            <AppText variant="bodyStrong" style={styles.flex}>
              Bill {payerName} đính kèm
            </AppText>
            <AppText variant="captionStrong" color={colors.brand}>
              Xem
            </AppText>
          </View>
        </Card>
      ) : null}

      {role.kind === 'debtor' && role.remaining > 0 ? (
        bankMissing ? (
          <Card tone="accent">
            <AppText variant="body">
              {payerName} chưa thêm tài khoản ngân hàng. Bạn có thể chuyển theo cách khác rồi bấm
              “Tôi đã chuyển”.
            </AppText>
          </Card>
        ) : recipient ? (
          <>
            <BankInfoCard recipient={recipient} />
            <AppText variant="caption" color={colors.textSecondary} align="center">
              Bấm “Trả ngay” để mở mã VietQR đã điền sẵn số tiền.
            </AppText>
          </>
        ) : null
      ) : null}

      {role.kind === 'payer' && role.toConfirm.length > 0 ? (
        <>
          <AppText variant="h3">Cần bạn xác nhận</AppText>
          {role.toConfirm.map((s) => (
            <Card key={s.id} tone="accent">
              <ListRow
                leading={<Avatar id={s.fromUserId} name={nameOf(s.fromUserId)} />}
                title={`${nameOf(s.fromUserId)} báo đã chuyển`}
                subtitle={`${formatCurrency(s.amount)} · ${shortDate(s.createdAt)}`}
              />
              <View style={styles.actions}>
                <View style={styles.flex}>
                  <Button
                    compact
                    variant="secondary"
                    title="Chưa nhận"
                    disabled={act.loading}
                    onPress={() => void respond(s.id, 'reject')}
                  />
                </View>
                <View style={styles.flex}>
                  <Button
                    compact
                    title="Đã nhận"
                    loading={act.loading}
                    onPress={() => void respond(s.id, 'confirm')}
                  />
                </View>
              </View>
            </Card>
          ))}
        </>
      ) : null}

      <AppText variant="h3">Phần của từng người</AppText>
      <Card>
        {expense.splits.map((s) => (
          <ListRow
            key={s.userId}
            leading={<Avatar id={s.userId} name={nameOf(s.userId)} size={36} />}
            title={nameOf(s.userId)}
            subtitle={formatCurrency(s.amount)}
            trailing={<StatusBadge {...splitBadge[s.status]} />}
          />
        ))}
      </Card>

      <Modal
        visible={billOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setBillOpen(false)}
      >
        <Pressable
          style={styles.viewer}
          accessibilityLabel="Đóng ảnh bill"
          onPress={() => setBillOpen(false)}
        >
          {expense.billImageUrl ? (
            <Image
              source={{ uri: expense.billImageUrl }}
              style={styles.full}
              resizeMode="contain"
            />
          ) : null}
        </Pressable>
      </Modal>

      <ReportPaidSheet
        visible={reportOpen}
        remaining={role.kind === 'debtor' ? role.remaining : 0}
        recipientName={payerName}
        loading={act.loading}
        error={act.error}
        onClose={() => setReportOpen(false)}
        onSubmit={(amount) => void report(amount)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  billRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  billThumb: { width: 48, height: 48, borderRadius: radius.sm, backgroundColor: colors.subtle },
  actions: { flexDirection: 'row', gap: space.sm },
  viewer: { flex: 1, backgroundColor: colors.ink, justifyContent: 'center' },
  full: { width: '100%', height: '80%' },
});
