import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { useAppSelector } from '@/core/store/hooks';
import { badgeText } from '@/features/notification/domain/usecases/notification.usecases';
import { receivedRoute } from '@/features/settlement/domain/receivedRoute';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { IconButton } from '@/shared/components/IconButton';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { SectionHeader } from '@/shared/components/SectionHeader';
import { SkeletonList } from '@/shared/components/Skeleton';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { hapticSuccess } from '@/shared/motion/haptics';
import { animateNextLayout } from '@/shared/motion/motion';
import { colors, radius, space } from '@/shared/theme';
import { formatCurrency, formatSignedCurrency } from '@/shared/utils/formatCurrency';
import type { Summary } from '../../domain/entities/Summary';
import { greetingFor, pendingCount } from '../../domain/usecases/summary.usecases';

export function HomeScreen() {
  const router = useRouter();
  const user = useAppSelector((s) => s.auth.user);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const load = useAsyncAction();
  const confirm = useAsyncAction();
  const runLoad = load.run;

  const reload = useCallback(
    () => runLoad(async () => setSummary(await container.home.summary.execute())),
    [runLoad],
  );
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const onConfirm = async (groupId: string, settlementId: string) => {
    const settlement = await confirm.run(() =>
      container.settlement.respond.execute(groupId, settlementId, 'confirm'),
    );
    if (settlement) {
      hapticSuccess();
      router.push(receivedRoute(groupId, settlement));
      // Gỡ thẻ ngay để danh sách dồn lên mượt; số liệu được tải lại khi quay về màn này.
      animateNextLayout();
      setSummary(
        (s) =>
          s && {
            ...s,
            actions: {
              ...s.actions,
              toConfirm: s.actions.toConfirm.filter((a) => a.settlementId !== settlementId),
            },
          },
      );
    }
  };

  const net = summary ? summary.toReceive - summary.toPay : 0;
  const unread = summary?.unreadNotifications ?? 0;
  const openGroups = summary?.groups.filter((g) => !g.archived) ?? [];
  const archivedGroups = summary?.groups.filter((g) => g.archived) ?? [];
  const count = summary ? pendingCount(summary) : 0;

  return (
    <Screen tabBarSpace bleed refreshing={load.loading && !!summary} onRefresh={reload}>
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <Avatar id={user?.id ?? 'me'} name={user?.displayName ?? '?'} size={56} />
          <View style={styles.flex}>
            <AppText variant="body" color={colors.positiveSoft}>
              {greetingFor(new Date().getHours())}
            </AppText>
            <AppText variant="title" color={colors.onBrand}>
              {user?.displayName}
            </AppText>
          </View>
          <View>
            <IconButton
              tone="brand"
              accessibilityLabel={unread > 0 ? `Thông báo, ${unread} mới` : 'Thông báo'}
              onPress={() => router.push('/notifications')}
            >
              <Feather name="bell" size={20} color={colors.onBrand} />
            </IconButton>
            {unread > 0 ? (
              <View style={styles.badge} pointerEvents="none">
                <AppText variant="microLabel">{badgeText(unread)}</AppText>
              </View>
            ) : null}
          </View>
          <IconButton
            tone="brand"
            accessibilityLabel="Mã QR kết bạn của tôi"
            onPress={() => router.push('/friends/my-qr')}
          >
            <Feather name="grid" size={20} color={colors.onBrand} />
          </IconButton>
        </View>
        <View style={styles.totals}>
          <View style={styles.totalCard}>
            <AppText variant="caption" color={colors.positiveSoft}>
              Bạn sẽ nhận
            </AppText>
            <AppText variant="h2" fit color={colors.onBrand}>
              {summary ? formatSignedCurrency(summary.toReceive) : '—'}
            </AppText>
          </View>
          <View style={styles.totalCard}>
            <AppText variant="caption" color={colors.positiveSoft}>
              Bạn cần trả
            </AppText>
            <AppText variant="h2" fit color={colors.accent}>
              {summary ? formatSignedCurrency(-summary.toPay) : '—'}
            </AppText>
          </View>
        </View>
        {openGroups.length > 0 ? (
          <View style={styles.netRow}>
            <View style={styles.netPill}>
              <AppText variant="captionStrong">Ròng {formatSignedCurrency(net)}</AppText>
            </View>
            <AppText variant="caption" color={colors.positiveSoft}>
              sau khi bù trừ {openGroups.length} nhóm
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <ErrorText
          message={load.error ?? confirm.error}
          onRetry={load.error ? () => void reload() : undefined}
        />
        {!summary && load.loading ? <SkeletonList /> : null}

        {summary && count > 0 ? (
          <>
            <SectionHeader
              title="Cần bạn xử lý"
              right={<StatusBadge tone="pending" label={`${count} việc`} />}
            />
            {summary.actions.toConfirm.map((a) => (
              <Card
                key={a.settlementId}
                tone="accent"
                onPress={() =>
                  a.expenseId
                    ? router.push(`/group/${a.groupId}/expense/${a.expenseId}`)
                    : router.push(`/group/${a.groupId}`)
                }
              >
                <ListRow
                  leading={<Avatar id={a.fromUserId} name={a.fromName} />}
                  title={`${a.fromName} báo đã chuyển`}
                  subtitle={`${formatCurrency(a.amount)} · ${a.groupName}`}
                  trailing={
                    <Button
                      compact
                      variant="secondary"
                      title="Xác nhận"
                      loading={confirm.loading}
                      onPress={() => void onConfirm(a.groupId, a.settlementId)}
                    />
                  }
                />
              </Card>
            ))}
            {summary.actions.toPay.map((a) => (
              <Card key={`${a.groupId}-${a.toUserId}`}>
                <ListRow
                  leading={<Avatar id={a.toUserId} name={a.toName} />}
                  title={`Bạn cần trả ${a.toName}`}
                  subtitle={`${formatCurrency(a.amount)} · ${a.groupName}`}
                  trailing={
                    <Button
                      compact
                      variant="action"
                      title="Trả ngay"
                      onPress={() =>
                        router.push(
                          `/group/${a.groupId}/settle?toUserId=${a.toUserId}&amount=${a.amount}`,
                        )
                      }
                    />
                  }
                />
              </Card>
            ))}
          </>
        ) : null}

        {summary ? (
          <SectionHeader
            title="Nhóm"
            right={<Button compact title="Nhóm mới" onPress={() => router.push('/group/create')} />}
          />
        ) : null}
        {summary && openGroups.length === 0 ? (
          <EmptyState
            mood="nogroup"
            title={archivedGroups.length > 0 ? 'Không có nhóm đang mở' : 'Chưa có nhóm nào'}
            message="Kết bạn trước, rồi tạo nhóm để bắt đầu ghi khoản chi chung."
          />
        ) : null}
        {openGroups.map((g) => (
          <Card key={g.id} onPress={() => router.push(`/group/${g.id}`)}>
            <ListRow
              leading={<Avatar kind="group" id={g.id} name={g.name} />}
              title={g.name}
              subtitle={`${g.memberCount} người · ${g.expenseCount} khoản`}
              amount={g.net}
              amountCaption={g.net > 0 ? 'Nhận về' : g.net < 0 ? 'Cần trả' : 'Đã xong'}
            />
          </Card>
        ))}
        {archivedGroups.length > 0 ? (
          <Button
            variant="ghost"
            icon={showArchived ? 'chevron-up' : 'chevron-down'}
            title={`Đã lưu trữ (${archivedGroups.length})`}
            onPress={() => {
              animateNextLayout();
              setShowArchived((v) => !v);
            }}
          />
        ) : null}
        {showArchived
          ? archivedGroups.map((g) => (
              <Card key={g.id} onPress={() => router.push(`/group/${g.id}`)}>
                <ListRow
                  leading={<Avatar kind="group" id={g.id} name={g.name} />}
                  title={g.name}
                  subtitle={`${g.memberCount} người · ${g.expenseCount} khoản`}
                  trailing={<Feather name="archive" size={20} color={colors.textSecondary} />}
                />
              </Card>
            ))
          : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: {
    backgroundColor: colors.brand,
    paddingHorizontal: space.screen,
    paddingTop: space.xl,
    paddingBottom: space.xl,
    borderBottomLeftRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
    gap: space.lg,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: 20,
    height: 20,
    paddingHorizontal: space.xs,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  totals: { flexDirection: 'row', gap: space.md },
  totalCard: {
    flex: 1,
    backgroundColor: colors.brandStrong,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.xs,
  },
  netRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  netPill: {
    backgroundColor: colors.accent,
    borderRadius: radius.full,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  body: { paddingHorizontal: space.screen, gap: space.md },
});
