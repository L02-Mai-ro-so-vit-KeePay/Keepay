import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { useAppSelector } from '@/core/store/hooks';
import { useUnread } from '@/features/notification/domain/unread';
import { RemindedDebtCard } from '@/features/settlement/presentation/components/RemindedDebtCard';
import { RespondActions } from '@/features/settlement/presentation/components/RespondActions';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { IconButton } from '@/shared/components/IconButton';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { SectionHeader } from '@/shared/components/SectionHeader';
import { Skeleton, SkeletonList } from '@/shared/components/Skeleton';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { animateNextLayout } from '@/shared/motion/motion';
import { colors, radius, space, themed } from '@/shared/theme';
import { formatCurrency, formatSignedCurrency } from '@/shared/utils/formatCurrency';
import { useAppRouter } from '@/shared/hooks/useAppRouter';
import { StarterCard } from '../components/StarterCard';
import type { PayAction, Summary } from '../../domain/entities/Summary';
import {
  greetingFor,
  groupStatus,
  pendingCount,
  sortGroups,
} from '../../domain/usecases/summary.usecases';

export function HomeScreen() {
  const router = useAppRouter();
  const user = useAppSelector((s) => s.auth.user);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const load = useAsyncAction();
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

  // Thông báo tới khi đang mở trang chủ thì tải lại ngay để thẻ nhắc hiện lên.
  const unread = useUnread();
  const known = summary?.unreadNotifications;
  useEffect(() => {
    if (known !== undefined && unread > known) void reload();
  }, [unread, known, reload]);

  const pay = (a: PayAction) =>
    router.push(`/group/${a.groupId}/settle?toUserId=${a.toUserId}&amount=${a.amount}`);

  const onResponded = (settlementId: string) => {
    // Gỡ thẻ ngay để danh sách dồn lên mượt, rồi mới tải lại số liệu.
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
    void reload();
  };

  const waiting = summary?.pendingOut ?? 0;
  const openGroups = sortGroups(summary?.groups.filter((g) => !g.archived) ?? []);
  const archivedGroups = summary?.groups.filter((g) => g.archived) ?? [];
  const reminded = summary?.actions.toPay.filter((a) => a.remindedAt) ?? [];
  const otherDebts = summary?.actions.toPay.filter((a) => !a.remindedAt) ?? [];
  const count = summary ? pendingCount(summary) : 0;

  return (
    <Screen tabBarSpace brandTop bleed refreshing={load.loading && !!summary} onRefresh={reload}>
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <Avatar id={user?.id ?? 'me'} name={user?.displayName ?? '?'} size={56} />
          <View style={styles.flex}>
            <AppText variant="body" color={colors.onBrandSoft}>
              {greetingFor(new Date().getHours())}
            </AppText>
            <AppText variant="title" color={colors.onBrand}>
              {user?.displayName}
            </AppText>
          </View>
          <IconButton
            tone="brand"
            accessibilityLabel="Mã QR kết bạn của tôi"
            onPress={() => router.push('/friends/my-qr')}
          >
            <MaterialCommunityIcons name="qrcode" size={22} color={colors.onBrand} />
          </IconButton>
        </View>
        <View style={styles.totals}>
          <View style={styles.totalCard}>
            <AppText variant="caption" color={colors.onBrandSoft}>
              Bạn sẽ nhận
            </AppText>
            {summary || load.error ? (
              <AppText variant="h2" fit color={colors.onBrand}>
                {summary ? formatSignedCurrency(summary.toReceive) : '—'}
              </AppText>
            ) : (
              <Skeleton height={28} width="70%" onBrand />
            )}
          </View>
          <View style={styles.totalCard}>
            <AppText variant="caption" color={colors.onBrandSoft}>
              Bạn cần trả
            </AppText>
            {summary || load.error ? (
              <AppText variant="h2" fit color={colors.accent}>
                {summary ? formatSignedCurrency(-summary.toPay) : '—'}
              </AppText>
            ) : (
              <Skeleton height={28} width="70%" onBrand />
            )}
          </View>
        </View>
        {waiting > 0 ? (
          <View style={styles.waiting}>
            <Feather name="clock" size={16} color={colors.onBrandSoft} />
            <AppText variant="caption" color={colors.onBrandSoft} style={styles.flex}>
              {formatCurrency(waiting)} đã chuyển, chờ xác nhận
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <ErrorText message={load.error} onRetry={() => reload()} />
        {!summary && load.loading ? <SkeletonList /> : null}

        {summary && count > 0 ? (
          <>
            <SectionHeader
              title="Cần bạn xử lý"
              right={<StatusBadge tone="pending" label={`${count} việc`} />}
            />
            {reminded.map((a) => (
              <RemindedDebtCard
                key={`${a.groupId}-${a.toUserId}`}
                amount={a.amount}
                groupName={a.groupName}
                toUserId={a.toUserId}
                toName={a.toName}
                onPay={() => pay(a)}
              />
            ))}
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
                  subtitle={`${formatCurrency(a.amount)}, ${a.groupName}`}
                  trailing={
                    <RespondActions
                      compact
                      groupId={a.groupId}
                      settlementId={a.settlementId}
                      fromName={a.fromName}
                      amount={a.amount}
                      onDone={() => onResponded(a.settlementId)}
                    />
                  }
                />
              </Card>
            ))}
            {otherDebts.map((a) => (
              <Card key={`${a.groupId}-${a.toUserId}`}>
                <ListRow
                  leading={<Avatar id={a.toUserId} name={a.toName} />}
                  title={`Bạn cần trả ${a.toName}`}
                  subtitle={`${formatCurrency(a.amount)}, ${a.groupName}`}
                  trailing={
                    <Button compact variant="action" title="Trả ngay" onPress={() => pay(a)} />
                  }
                />
              </Card>
            ))}
          </>
        ) : null}

        {summary ? (
          <SectionHeader
            title="Nhóm"
            right={
              <Button
                compact
                variant="secondary"
                icon="plus"
                title="Nhóm mới"
                onPress={() => router.push('/group/create')}
              />
            }
          />
        ) : null}
        {summary && summary.groups.length === 0 ? (
          <StarterCard />
        ) : summary && openGroups.length === 0 ? (
          <EmptyState
            mood="nogroup"
            title="Không có nhóm đang mở"
            message="Mở lại nhóm cũ hoặc tạo nhóm mới để ghi khoản chi."
            actionLabel="Tạo nhóm"
            onAction={() => router.push('/group/create')}
          />
        ) : null}
        {openGroups.map((g) => (
          <Card key={g.id} onPress={() => router.push(`/group/${g.id}`)}>
            <ListRow
              leading={<Avatar kind="group" id={g.id} name={g.name} />}
              title={g.name}
              subtitle={`${g.memberCount} người, ${g.expenseCount} khoản`}
              amount={g.open}
              amountCaption={groupStatus(g)}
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
                  subtitle={`${g.memberCount} người, ${g.expenseCount} khoản`}
                  trailing={<Feather name="archive" size={20} color={colors.textSecondary} />}
                />
              </Card>
            ))
          : null}
      </View>
    </Screen>
  );
}

const styles = themed(() =>
  StyleSheet.create({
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
    totals: { flexDirection: 'row', gap: space.md },
    totalCard: {
      flex: 1,
      backgroundColor: colors.brandStrong,
      borderRadius: radius.md,
      padding: space.lg,
      gap: space.xs,
    },
    waiting: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    body: { paddingHorizontal: space.screen, gap: space.md },
  }),
);
