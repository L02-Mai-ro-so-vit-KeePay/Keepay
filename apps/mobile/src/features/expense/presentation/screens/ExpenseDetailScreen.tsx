import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { isExpenseLocked } from '@keepay/shared';
import { useCallback, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { markPushUseful } from '@/core/push/pushPrompt';
import { useAppSelector } from '@/core/store/hooks';
import type { Balances, GroupMember } from '@/features/group/domain/entities/Group';
import { everyone } from '@/features/group/domain/membership';
import type { PaymentQr } from '@/features/settlement/domain/entities/PaymentQr';
import { BankInfoCard } from '@/features/settlement/presentation/components/BankInfoCard';
import { PayByBank } from '@/features/settlement/presentation/components/PayByBank';
import {
  CancelReportSheet,
  type CancelTarget,
} from '@/features/settlement/presentation/components/CancelReportSheet';
import {
  ReminderSheet,
  type ReminderTarget,
} from '@/features/settlement/presentation/components/ReminderSheet';
import { ReportPaidSheet } from '@/features/settlement/presentation/components/ReportPaidSheet';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { RemoteImage } from '@/shared/components/RemoteImage';
import { SkeletonList } from '@/shared/components/Skeleton';
import { showToast } from '@/shared/components/Toast';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { hapticSuccess } from '@/shared/motion/haptics';
import { colors, radius, space, themed } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { shortDate } from '@/shared/utils/timeAgo';
import { useAppRouter } from '@/shared/hooks/useAppRouter';
import type { Expense } from '../../domain/entities/Expense';
import { roleIn } from '../../domain/expenseRole';
import { isEvenSplit } from '../../domain/expenseStats';
import { applyGroupOffset, owedTo } from '../../domain/groupOffset';
import { DebtorSummaryCard } from '../components/DebtorSummaryCard';
import { ParticipantCard } from '../components/ParticipantCard';
import { PayerSummaryCard } from '../components/PayerSummaryCard';

interface Props {
  groupId: string;
  expenseId: string;
}

/** Chi tiết khoản chi: người nợ thấy cách trả (thiết kế 49), người trả hộ theo dõi và xác nhận (48). */
export function ExpenseDetailScreen({ groupId, expenseId }: Props) {
  const router = useAppRouter();
  const meId = useAppSelector((s) => s.auth.user?.id) ?? '';
  const [expense, setExpense] = useState<Expense | null>(null);
  const [balances, setBalances] = useState<Balances | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [formerIds, setFormerIds] = useState<string[]>([]);
  const [qr, setQr] = useState<PaymentQr | null>(null);
  const [bankMissing, setBankMissing] = useState(false);
  const [cancelling, setCancelling] = useState<CancelTarget | null>(null);
  const [archived, setArchived] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [remind, setRemind] = useState<ReminderTarget | null>(null);
  const [billOpen, setBillOpen] = useState(false);
  const load = useAsyncAction();
  const act = useAsyncAction({ toast: true });

  const refresh = useCallback(
    () =>
      load.run(async () => {
        const [raw, g, b] = await Promise.all([
          container.expense.get.execute(groupId, expenseId),
          container.group.detail.execute(groupId),
          container.group.balances.execute(groupId),
        ]);
        const e = applyGroupOffset(raw, b);
        setExpense(e);
        setBalances(b);
        setMembers(everyone(g));
        setArchived(!!g.archivedAt);
        setGroupName(g.name);
        setFormerIds(g.formerMembers.map((m) => m.id));
        const role = roleIn(e, meId, owedTo(b, meId, e.paidById));
        if (role.kind !== 'debtor' || role.remaining === 0) return;
        // API QR lỗi = người trả hộ chưa thêm tài khoản ngân hàng.
        try {
          setQr(
            await container.settlement.paymentQr.execute(groupId, {
              toUserId: e.paidById,
              amount: role.remaining,
            }),
          );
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

  if (!expense || !balances)
    return (
      <Screen header={<TopBar title="Khoản chi" />}>
        {load.error ? (
          <ErrorText message={load.error} onRetry={() => refresh()} />
        ) : (
          <SkeletonList />
        )}
      </Screen>
    );

  const role = roleIn(expense, meId, owedTo(balances, meId, expense.paidById));
  const payerName = nameOf(expense.paidById);
  const myStatus = expense.splits.find((s) => s.userId === meId)?.status;
  /** Phần đã gộp vào Công nợ, chỉ nói với người liên quan. */
  const inGroup =
    role.kind === 'payer'
      ? expense.splits.some((s) => s.status === 'inGroup')
      : myStatus === 'inGroup';
  const due = role.kind === 'debtor' && role.remaining > 0;
  const title =
    role.kind === 'payer' ? 'Khoản chi của bạn' : due ? 'Khoản chi cần trả' : 'Chi tiết khoản chi';
  /** Chỉ còn lần báo đang chờ chặn việc sửa: những người này huỷ báo là sửa được. */
  const waitingNames = expense.settlements.some((x) => x.status === 'CONFIRMED')
    ? []
    : [
        ...new Set(
          expense.settlements
            .filter((x) => x.status === 'PENDING')
            .map((x) => nameOf(x.fromUserId)),
        ),
      ];
  const paidAtOf = (userId: string) =>
    expense.settlements
      .filter((x) => x.fromUserId === userId && x.status === 'CONFIRMED')
      .map((x) => x.createdAt)
      .sort()
      .at(-1);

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
      hapticSuccess();
      setReportOpen(false);
      showToast(`Đã báo ${payerName}, chờ xác nhận`);
      markPushUseful();
      void refresh();
    }
  };

  const remove = async () => {
    const done = await act.run(() => container.expense.remove.execute(groupId, expenseId));
    if (!done) return;
    setDeleteOpen(false);
    showToast('Đã xoá khoản chi');
    router.dismissTo(`/group/${groupId}`);
  };

  const footer =
    role.kind === 'debtor' && role.remaining > 0 ? (
      <Button
        variant={qr ? 'secondary' : 'primary'}
        icon="check"
        title="Tôi đã chuyển"
        loading={act.loading}
        onPress={() => setReportOpen(true)}
      />
    ) : undefined;

  return (
    <Screen
      header={<TopBar title={title} />}
      footer={footer}
      refreshing={load.loading}
      onRefresh={() => void refresh()}
    >
      {role.kind === 'payer' ? (
        <PayerSummaryCard expense={expense} />
      ) : (
        <DebtorSummaryCard
          expense={expense}
          payerName={payerName}
          due={due}
          caption={
            role.kind === 'viewer'
              ? 'Bạn không có phần trong khoản này'
              : due
                ? 'Bạn cần trả'
                : role.pending > 0
                  ? `Đang chờ ${payerName} xác nhận`
                  : myStatus === 'pending'
                    ? 'Đang chờ xác nhận trong công nợ nhóm'
                    : myStatus === 'offset'
                      ? 'Đã bù trừ trong công nợ nhóm'
                      : myStatus === 'inGroup'
                        ? 'Phần của bạn, tính trong công nợ nhóm'
                        : 'Bạn đã trả xong'
          }
          amount={role.kind === 'debtor' ? role.remaining || role.share : expense.amount}
          badge={
            role.kind === 'viewer'
              ? undefined
              : due
                ? { label: 'Chưa trả', tone: 'rejected' }
                : role.pending > 0 || myStatus === 'pending'
                  ? { label: 'Chờ xác nhận', tone: 'pending' }
                  : myStatus === 'inGroup'
                    ? { label: 'Trong công nợ', tone: 'neutral' }
                    : { label: myStatus === 'offset' ? 'Đã bù trừ' : 'Đã trả', tone: 'done' }
          }
        />
      )}

      <ErrorText
        message={load.error ?? act.error}
        onRetry={load.error ? () => refresh() : undefined}
      />

      {expense.billImageUrl ? (
        <Card
          onPress={() => setBillOpen(true)}
          accessibilityLabel={`Xem bill ${payerName} đính kèm`}
        >
          <View style={styles.billRow}>
            <RemoteImage uri={expense.billImageUrl} style={styles.billThumb} />
            <View style={styles.flex}>
              <AppText variant="bodyStrong">Bill {payerName} đính kèm</AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                Chạm để xem ảnh
              </AppText>
            </View>
            <Feather name="chevron-right" size={20} color={colors.textSecondary} />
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
        ) : qr ? (
          <>
            <PayByBank qr={qr} onTransferred={() => void report(qr.amount)} />
            <BankInfoCard qr={qr} title={`Chuyển khoản cho ${payerName}`} />
          </>
        ) : load.error ? null : (
          <SkeletonList count={2} />
        )
      ) : null}

      {role.kind === 'debtor'
        ? role.waiting.map((s) => (
            <Card key={s.id}>
              <ListRow
                title={`Bạn báo đã chuyển ${formatCurrency(s.amount)}`}
                subtitle={shortDate(s.createdAt)}
                trailing={
                  <Button
                    compact
                    variant="ghost"
                    title="Huỷ"
                    onPress={() =>
                      setCancelling({
                        settlementId: s.id,
                        amount: s.amount,
                        recipientName: payerName,
                      })
                    }
                  />
                }
              />
            </Card>
          ))
        : null}

      <AppText variant="h3">{role.kind === 'payer' ? 'Ai đã trả' : 'Phần của từng người'}</AppText>
      <View style={styles.list}>
        {expense.splits
          .filter((s) => role.kind !== 'payer' || s.userId !== meId)
          .map((s) => (
            <ParticipantCard
              key={s.userId}
              userId={s.userId}
              name={nameOf(s.userId)}
              amount={s.amount}
              status={s.status}
              paidAt={s.status === 'paid' ? paidAtOf(s.userId) : undefined}
              toConfirm={
                role.kind === 'payer' ? role.toConfirm.filter((x) => x.fromUserId === s.userId) : []
              }
              groupId={groupId}
              onResponded={() => void refresh()}
              onRemind={
                role.kind === 'payer' && s.status === 'unpaid'
                  ? () => {
                      const amount = owedTo(balances, s.userId, meId);
                      // Nợ còn gồm khoản khác thì nhắc cả số ở Công nợ, khớp với trang chủ của họ.
                      const only = amount === s.amount - s.paidAmount;
                      setRemind({
                        userId: s.userId,
                        name: nameOf(s.userId),
                        amount,
                        groupId,
                        groupName,
                        ...(only ? { expenseId, expenseName: expense.description } : {}),
                      });
                    }
                  : undefined
              }
            />
          ))}
      </View>
      {inGroup ? (
        <>
          <AppText variant="caption" color={colors.textSecondary}>
            Nợ trong nhóm đã được bù trừ. Ai cần chuyển cho ai, bao nhiêu, xem ở Công nợ.
          </AppText>
          <Button
            variant="secondary"
            title="Xem công nợ nhóm"
            onPress={() => router.push(`/group/${groupId}?tab=debts`)}
          />
        </>
      ) : null}
      {role.kind === 'payer' ? (
        <AppText variant="caption" color={colors.textSecondary}>
          {isEvenSplit(expense) ? 'Chia đều' : 'Chia riêng'} {expense.splits.length} người, ngày{' '}
          {shortDate(expense.createdAt)}
        </AppText>
      ) : null}

      {role.kind !== 'payer' || archived ? null : isExpenseLocked(expense.settlements) ? (
        <Card tone="accent">
          <AppText variant="body">
            {waitingNames.length > 0
              ? `Muốn sửa hoặc xoá, nhờ ${waitingNames.join(', ')} huỷ lần báo đã chuyển trước.`
              : 'Đã có người trả nên không sửa, xoá được nữa.'}
          </AppText>
          {waitingNames.length === 0 ? (
            <Button
              compact
              variant="secondary"
              icon="plus"
              title="Ghi khoản điều chỉnh"
              onPress={() =>
                router.push({
                  pathname: '/group/[id]/create-expense',
                  params: { id: groupId, description: `Điều chỉnh: ${expense.description}` },
                })
              }
            />
          ) : null}
        </Card>
      ) : expense.splits.some((s) => formerIds.includes(s.userId)) ? (
        <AppText variant="caption" color={colors.textSecondary}>
          Có người trong khoản này đã rời nhóm nên không sửa, xoá được nữa.
        </AppText>
      ) : (
        <View style={styles.manage}>
          <Button
            variant="secondary"
            icon="edit-2"
            title="Sửa khoản chi"
            onPress={() => router.push(`/group/${groupId}/edit-expense?expenseId=${expenseId}`)}
          />
          <Button
            variant="danger"
            icon="trash-2"
            title="Xoá khoản chi"
            onPress={() => setDeleteOpen(true)}
          />
        </View>
      )}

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
            <RemoteImage
              uri={expense.billImageUrl}
              style={styles.full}
              resizeMode="contain"
              tint={colors.paper}
              accessibilityLabel="Ảnh bill"
            />
          ) : null}
        </Pressable>
      </Modal>

      <CancelReportSheet
        groupId={groupId}
        target={cancelling}
        onClose={() => setCancelling(null)}
        onCancelled={() => void refresh()}
      />

      <ReminderSheet target={remind} onClose={() => setRemind(null)} />

      <Sheet visible={deleteOpen} onClose={() => setDeleteOpen(false)} title="Xoá khoản chi này?">
        <AppText variant="body" color={colors.textSecondary}>
          “{expense.description}” {formatCurrency(expense.amount)} sẽ bị xoá với cả nhóm và không
          khôi phục được. Công nợ được tính lại ngay.
        </AppText>
        <ErrorText message={act.error} />
        <Button title="Giữ lại" onPress={() => setDeleteOpen(false)} />
        <Button
          variant="danger"
          icon="trash-2"
          title="Xoá khoản chi"
          loading={act.loading}
          onPress={() => void remove()}
        />
      </Sheet>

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

const styles = themed(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    billRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    billThumb: { width: 48, height: 48, borderRadius: radius.sm, backgroundColor: colors.subtle },
    list: { gap: space.sm },
    manage: { gap: space.xs },
    viewer: { flex: 1, backgroundColor: colors.night, justifyContent: 'center' },
    full: { width: '100%', height: '80%' },
  }),
);
