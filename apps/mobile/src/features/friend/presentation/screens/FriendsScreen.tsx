import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { useAppSelector } from '@/core/store/hooks';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Card } from '@/shared/components/Card';
import { Chip, ChipGroup } from '@/shared/components/Chip';
import { EmptyState } from '@/shared/components/EmptyState';
import { IconButton } from '@/shared/components/IconButton';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { SearchField } from '@/shared/components/SearchField';
import { Sheet } from '@/shared/components/Sheet';
import { SkeletonList } from '@/shared/components/Skeleton';
import { showToast } from '@/shared/components/Toast';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, space } from '@/shared/theme';
import type { Friend } from '../../domain/entities/Friend';
import type { FriendDebt, FriendDebtGroup } from '../../domain/entities/FriendDebt';
import { filterFriends, type FriendFilter } from '../../domain/friendDebts';
import { AddFriendSheet } from '../components/AddFriendSheet';

const filters: { value: FriendFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'owesMe', label: 'Nợ bạn' },
  { value: 'iOwe', label: 'Bạn nợ' },
];

function debtLine(name: string, debt?: FriendDebt): string {
  if (!debt) return 'Đã xong, không ai nợ ai';
  if (debt.net === 0) return 'Hai bên bằng nhau';
  return debt.net > 0 ? `${name} nợ bạn` : `Bạn nợ ${name}`;
}

function debtCaption(debt?: FriendDebt): string {
  if (!debt) return 'Hết nợ';
  if (debt.pending) return 'Chờ xác nhận';
  if (debt.groups.length > 1) return `${debt.groups.length} nhóm`;
  return debt.net < 0 ? 'Trả ngay' : (debt.groups[0]?.groupName ?? '');
}

/** Tab Bạn bè (thiết kế 06): ai đang nợ ai, tìm và lọc nhanh. */
export function FriendsScreen() {
  const router = useRouter();
  const meId = useAppSelector((s) => s.auth.user?.id) ?? '';
  const [friends, setFriends] = useState<Friend[] | null>(null);
  /** null = chưa tải được công nợ: không hiện số để khỏi báo nhầm là hết nợ. */
  const [debts, setDebts] = useState<Record<string, FriendDebt> | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FriendFilter>('all');
  const [adding, setAdding] = useState(false);
  const [picking, setPicking] = useState<Friend | null>(null);
  const load = useAsyncAction();
  const runLoad = load.run;

  const reload = useCallback(
    () =>
      runLoad(async () => {
        setFriends(await container.friend.list.execute());
        setDebts(await container.friend.debts.execute(meId));
      }),
    [runLoad, meId],
  );
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const openGroupDebt = (friendId: string, g: FriendDebtGroup, pending: boolean) => {
    setPicking(null);
    // Đang có lần chuyển chờ xác nhận thì mở nhóm để xem, không mời trả thêm lần nữa.
    if (g.amount < 0 && !pending)
      router.push(`/group/${g.groupId}/settle?toUserId=${friendId}&amount=${-g.amount}`);
    else router.push(`/group/${g.groupId}`);
  };
  const openFriend = (f: Friend, debt: FriendDebt) => {
    if (debt.groups.length === 1) openGroupDebt(f.id, debt.groups[0]!, debt.pending);
    else setPicking(f);
  };

  const shown = friends ? filterFriends(friends, debts ?? {}, query, filter) : [];
  const pickedDebt = picking ? debts?.[picking.id] : undefined;

  return (
    <Screen tabBarSpace refreshing={load.loading && !!friends} onRefresh={() => void reload()}>
      <View style={styles.header}>
        <AppText variant="h1">Bạn bè</AppText>
        <IconButton tone="brand" accessibilityLabel="Thêm bạn" onPress={() => setAdding(true)}>
          <Feather name="plus" size={22} color={colors.onBrand} />
        </IconButton>
      </View>

      <ErrorText message={load.error} onRetry={() => void reload()} />
      {!friends && load.loading ? <SkeletonList /> : null}
      {friends && friends.length === 0 ? (
        <EmptyState
          icon="user-plus"
          title="Chưa có bạn bè"
          message="Bấm dấu cộng để thêm bằng số điện thoại hoặc mã QR."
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
                  onPress={debt ? () => openFriend(f, debt) : undefined}
                  accessibilityLabel={`${f.displayName}, ${debts ? debtLine(f.displayName, debt) : f.phone}`}
                >
                  <ListRow
                    leading={<Avatar id={f.id} name={f.displayName} size={48} />}
                    title={f.displayName}
                    subtitle={debts ? debtLine(f.displayName, debt) : f.phone}
                    amount={debts ? (debt?.net ?? 0) : undefined}
                    amountCaption={debtCaption(debt)}
                  />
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
        onClose={() => setAdding(false)}
        onAdded={(friend) => {
          setAdding(false);
          showToast(`Đã kết bạn với ${friend.displayName}`);
          void reload();
        }}
      />
      <Sheet
        visible={!!picking}
        onClose={() => setPicking(null)}
        title={`Bạn và ${picking?.displayName ?? ''}`}
      >
        {picking && pickedDebt
          ? pickedDebt.groups.map((g) => (
              <Card
                key={g.groupId}
                onPress={() => openGroupDebt(picking.id, g, pickedDebt.pending)}
              >
                <ListRow
                  title={g.groupName}
                  amount={g.amount}
                  amountCaption={g.amount < 0 && !pickedDebt.pending ? 'Trả ngay' : 'Xem nhóm'}
                />
              </Card>
            ))
          : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  item: { paddingVertical: space.xs },
  list: { gap: space.sm },
});
