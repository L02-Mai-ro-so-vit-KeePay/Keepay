import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { useAppSelector } from '@/core/store/hooks';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Banner } from '@/shared/components/Banner';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { IconButton } from '@/shared/components/IconButton';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { SegmentedControl } from '@/shared/components/SegmentedControl';
import { SkeletonList } from '@/shared/components/Skeleton';
import { showToast } from '@/shared/components/Toast';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, space } from '@/shared/theme';
import { formatCurrency, formatSignedCurrency } from '@/shared/utils/formatCurrency';
import { AddMembersSheet } from '../components/AddMembersSheet';
import { DebtsTab } from '../components/DebtsTab';
import { ExpenseCard } from '../components/ExpenseCard';
import { GroupSettingsSheet } from '../components/GroupSettingsSheet';
import { HistoryTab } from '../components/HistoryTab';
import { everyone } from '../../domain/membership';
import { useGroupDetail } from '../hooks/useGroupDetail';

type Tab = 'expenses' | 'debts' | 'history';
const tabs: { value: Tab; label: string }[] = [
  { value: 'expenses', label: 'Khoản chi' },
  { value: 'debts', label: 'Công nợ' },
  { value: 'history', label: 'Lịch sử' },
];

export function GroupDetailScreen({ groupId }: { groupId: string }) {
  const router = useRouter();
  const meId = useAppSelector((s) => s.auth.user?.id ?? '');
  const { detail, balances, expenses, loading, error, reload } = useGroupDetail(groupId);
  const [tab, setTab] = useState<Tab>('expenses');
  const [adding, setAdding] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const reopen = useAsyncAction();

  const reopenGroup = async () => {
    const ok = await reopen.run(() => container.group.setArchived.execute(groupId, false));
    if (!ok) return;
    showToast('Đã mở lại nhóm');
    void reload();
  };
  const people = detail ? everyone(detail) : [];
  const nameOf = (id: string) => people.find((m) => m.id === id)?.displayName ?? '?';
  const myNet = balances?.net[meId] ?? 0;
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const openExpense = (expenseId: string) => router.push(`/group/${groupId}/expense/${expenseId}`);

  return (
    <Screen
      refreshing={loading && !!detail}
      onRefresh={() => void reload()}
      header={
        <TopBar
          right={
            <View style={styles.headerRight}>
              <View style={styles.avatars}>
                {detail?.members.slice(0, 4).map((m, i) => (
                  <View key={m.id} style={{ marginLeft: i === 0 ? 0 : -10 }}>
                    <Avatar id={m.id} name={m.displayName} size={32} />
                  </View>
                ))}
              </View>
              {detail && balances ? (
                <IconButton
                  accessibilityLabel="Tuỳ chọn nhóm"
                  onPress={() => setSettingsOpen(true)}
                >
                  <Feather name="more-horizontal" size={20} color={colors.ink} />
                </IconButton>
              ) : null}
            </View>
          }
        />
      }
      footer={
        detail?.archivedAt ? (
          <Button
            variant="secondary"
            title="Mở lại nhóm"
            loading={reopen.loading}
            onPress={() => void reopenGroup()}
          />
        ) : (
          <Button
            variant="action"
            title="Ghi khoản chi"
            icon="plus"
            onPress={() => router.push(`/group/${groupId}/create-expense`)}
          />
        )
      }
    >
      <ErrorText message={error} onRetry={() => void reload()} />
      <ErrorText message={reopen.error} />
      {detail?.archivedAt ? (
        <Banner message="Nhóm đã lưu trữ, chỉ xem được. Mở lại nhóm để ghi tiếp." />
      ) : null}
      {detail ? (
        <View style={styles.titleBlock}>
          <AppText variant="h1">{detail.name}</AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {detail.members.length} người · {expenses.length} khoản · {formatCurrency(total)}
          </AppText>
        </View>
      ) : error ? null : (
        <SkeletonList />
      )}

      {balances ? (
        <Card tone={myNet >= 0 ? 'positive' : 'negative'} onPress={() => setTab('debts')}>
          <View style={styles.netRow}>
            <View style={styles.flex}>
              <AppText variant="caption" color={colors.textSecondary}>
                {myNet > 0 ? 'Bạn sẽ nhận' : myNet < 0 ? 'Bạn cần trả' : 'Bạn đã huề'}
              </AppText>
              <AppText variant="amountL" fit color={myNet >= 0 ? colors.brand : colors.negative}>
                {formatSignedCurrency(myNet)}
              </AppText>
            </View>
            <Feather name="arrow-right-circle" size={32} color={colors.brand} />
          </View>
        </Card>
      ) : null}

      {detail ? <SegmentedControl options={tabs} value={tab} onChange={setTab} /> : null}

      {detail && tab === 'expenses' ? (
        expenses.length === 0 ? (
          <EmptyState
            mood="noexpense"
            title="Chưa có khoản chi"
            message="Ai trả tiền thì ghi lại, KeePay tự chia và nhắc mọi người."
          />
        ) : (
          expenses.map((e) => (
            <ExpenseCard
              key={e.id}
              expense={e}
              meId={meId}
              payerName={nameOf(e.paidById)}
              onPress={() => openExpense(e.id)}
            />
          ))
        )
      ) : null}
      {tab === 'debts' && balances ? (
        <DebtsTab
          groupId={groupId}
          groupName={detail?.name ?? ''}
          meId={meId}
          balances={balances}
          nameOf={nameOf}
          onChanged={() => void reload()}
        />
      ) : null}
      {detail && tab === 'history' ? (
        <HistoryTab groupId={groupId} meId={meId} nameOf={nameOf} onOpenExpense={openExpense} />
      ) : null}

      {detail && balances ? (
        <GroupSettingsSheet
          group={detail}
          balances={balances}
          meId={meId}
          visible={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          onAddMembers={() => {
            setSettingsOpen(false);
            setAdding(true);
          }}
          onShowDebts={() => {
            setSettingsOpen(false);
            setTab('debts');
          }}
          onRenamed={() => {
            setSettingsOpen(false);
            showToast('Đã đổi tên nhóm');
            void reload();
          }}
          onArchived={() => {
            setSettingsOpen(false);
            showToast('Đã lưu trữ nhóm');
            void reload();
          }}
          onLeft={() => {
            setSettingsOpen(false);
            showToast(`Đã rời nhóm ${detail.name}`);
            router.dismissTo('/');
          }}
        />
      ) : null}
      {detail ? (
        <AddMembersSheet
          groupId={groupId}
          memberIds={detail.memberIds}
          visible={adding}
          onClose={() => setAdding(false)}
          onAdded={() => {
            setAdding(false);
            void reload();
          }}
          onInviteFriends={() => {
            setAdding(false);
            router.push('/friends/my-qr');
          }}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  avatars: { flexDirection: 'row' },
  titleBlock: { gap: space.xs },
  netRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
});
