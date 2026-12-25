import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { useAppSelector } from '@/core/store/hooks';
import { FirstGuide } from '@/features/guide/presentation/components/FirstGuide';
import {
  ReminderSheet,
  type ReminderTarget,
} from '@/features/settlement/presentation/components/ReminderSheet';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Card } from '@/shared/components/Card';
import { Chip, ChipGroup } from '@/shared/components/Chip';
import { EmptyState } from '@/shared/components/EmptyState';
import { IconButton } from '@/shared/components/IconButton';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { SearchField } from '@/shared/components/SearchField';
import { Skeleton, SkeletonList } from '@/shared/components/Skeleton';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { showToast } from '@/shared/components/Toast';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, space } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { useAppRouter } from '@/shared/hooks/useAppRouter';
import type { Friend } from '../../domain/entities/Friend';
import type { FriendDebt, FriendDebtGroup } from '../../domain/entities/FriendDebt';
import type { FriendRequests } from '../../domain/entities/FriendRequest';
import { filterFriends, type FriendFilter } from '../../domain/friendDebts';
import { AddFriendSheet } from '../components/AddFriendSheet';
import { FriendRequestList } from '../components/FriendRequestList';
import { FriendSheet } from '../components/FriendSheet';

const filters: { value: FriendFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'owesMe', label: 'Nợ tôi' },
  { value: 'iOwe', label: 'Tôi nợ' },
];

function debtLine(debt?: FriendDebt): string {
  if (!debt) return 'Không ai nợ ai';
  if (debt.groups.length === 0) return 'Không còn khoản cần chuyển';
  return debt.groups.map((g) => g.groupName).join(', ');
}

function debtCaption(debt: FriendDebt): string {
  if (debt.net === 0) return 'Hai bên bằng nhau';
  return debt.net > 0 ? 'Nợ bạn' : 'Bạn nợ';
}

/** Tab Bạn bè (thiết kế 06): ai đang nợ ai, tìm và lọc nhanh. */
export function FriendsScreen() {
  const router = useAppRouter();
  const meId = useAppSelector((s) => s.auth.user?.id) ?? '';
  const [friends, setFriends] = useState<Friend[] | null>(null);
  /** null = chưa tải được công nợ: không hiện số để khỏi báo nhầm là hết nợ. */
  const [debts, setDebts] = useState<Record<string, FriendDebt> | null>(null);
  const [requests, setRequests] = useState<FriendRequests>({ incoming: [], outgoing: [] });
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FriendFilter>('all');
  const [adding, setAdding] = useState(false);
  const [remind, setRemind] = useState<ReminderTarget | null>(null);
  const [picking, setPicking] = useState<Friend | null>(null);
  const load = useAsyncAction();
  const runLoad = load.run;

  const reload = useCallback(
    () =>
      runLoad(async () => {
        const [list, pending] = await Promise.all([
          container.friend.list.execute(),
          container.friend.requests.execute(),
        ]);
        setFriends(list);
        setRequests(pending);
        setDebts(await container.friend.debts.execute(meId));
      }),
    [runLoad, meId],
  );
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const openGroup = (g: FriendDebtGroup) => {
    setPicking(null);
    router.push(`/group/${g.groupId}`);
  };
  const settle = (friend: Friend, g: FriendDebtGroup) => {
    setPicking(null);
    if (g.amount < 0)
      router.push(`/group/${g.groupId}/settle?toUserId=${friend.id}&amount=${-g.amount}`);
    else
      setRemind({
        userId: friend.id,
        name: friend.displayName,
        amount: g.amount,
        groupId: g.groupId,
        groupName: g.groupName,
      });
  };
  const shown = friends ? filterFriends(friends, debts ?? {}, query, filter) : [];

  return (
    <Screen tabBarSpace refreshing={load.loading && !!friends} onRefresh={() => void reload()}>
      <FirstGuide id="friend" />
      <View style={styles.header}>
        <AppText variant="h1">Bạn bè</AppText>
        <IconButton tone="brand" accessibilityLabel="Thêm bạn" onPress={() => setAdding(true)}>
          <Feather name="plus" size={22} color={colors.onBrand} />
        </IconButton>
      </View>

      <ErrorText message={load.error} onRetry={() => reload()} />
      <FriendRequestList requests={requests} onChanged={() => void reload()} />
      {!friends && load.loading ? <SkeletonList /> : null}
      {friends && friends.length === 0 ? (
        <EmptyState
          mood="nofriend"
          title="Chưa có bạn bè"
          message="Thêm bằng số điện thoại, email, mã QR hoặc gửi link mời."
          actionLabel="Thêm bạn"
          onAction={() => setAdding(true)}
        />
      ) : null}
      {friends && friends.length > 0 ? (
        <>
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder="Tìm tên hoặc số điện thoại"
          />
          <ChipGroup>
            {filters.map((f) => (
              <Chip
                key={f.value}
                label={f.label}
                selected={filter === f.value}
                onPress={() => setFilter(f.value)}
              />
            ))}
          </ChipGroup>
          <View style={styles.list}>
            {shown.map((f) => {
              const debt = debts?.[f.id];
              return (
                <Card
                  key={f.id}
                  style={styles.item}
                  onPress={() => setPicking(f)}
                  accessibilityLabel={`${f.displayName}, ${
                    debt?.net
                      ? `${debtCaption(debt)} ${formatCurrency(Math.abs(debt.net))}`
                      : debts
                        ? debtLine(debt)
                        : f.phone
                  }`}
                >
                  <ListRow
                    leading={<Avatar id={f.id} name={f.displayName} size={48} />}
                    title={f.displayName}
                    subtitle={debts ? debtLine(debt) : f.phone}
                    amount={debt && debt.groups.length > 0 ? debt.net : undefined}
                    amountCaption={debt ? debtCaption(debt) : undefined}
                    trailing={debts || load.error ? undefined : <Skeleton height={16} width={64} />}
                  />
                  {debt && debt.pendingIn + debt.pendingOut > 0 ? (
                    <View style={styles.badges}>
                      {debt.pendingIn > 0 ? (
                        <StatusBadge
                          tone="pending"
                          label={`${formatCurrency(debt.pendingIn)} chờ bạn xác nhận`}
                        />
                      ) : null}
                      {debt.pendingOut > 0 ? (
                        <StatusBadge
                          tone="pending"
                          label={`Đã báo chuyển ${formatCurrency(debt.pendingOut)}`}
                        />
                      ) : null}
                    </View>
                  ) : null}
                </Card>
              );
            })}
          </View>
          {shown.length === 0 ? (
            <AppText variant="body" color={colors.textSecondary} align="center">
              Không tìm thấy ai phù hợp.
            </AppText>
          ) : null}
        </>
      ) : null}

      <AddFriendSheet
        visible={adding}
        onClose={() => {
          setAdding(false);
          void reload();
        }}
      />
      <FriendSheet
        friend={picking}
        debt={picking ? debts?.[picking.id] : undefined}
        onClose={() => setPicking(null)}
        onOpenGroup={openGroup}
        onSettle={settle}
        onUnfriended={(friend) => {
          setPicking(null);
          showToast(`Đã huỷ kết bạn với ${friend.displayName}`);
          void reload();
        }}
      />
      <ReminderSheet target={remind} onClose={() => setRemind(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  item: { paddingVertical: space.xs },
  badges: { gap: space.xs, marginBottom: space.md },
  list: { gap: space.sm },
});
