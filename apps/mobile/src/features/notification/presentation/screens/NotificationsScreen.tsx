import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState, type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { routeForPush } from '@/core/push/pushRoute';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { IconTile } from '@/shared/components/IconTile';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { SkeletonList } from '@/shared/components/Skeleton';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, space } from '@/shared/theme';
import { timeAgo } from '@/shared/utils/timeAgo';
import type { AppNotification } from '../../domain/entities/AppNotification';

const icons: Record<string, ComponentProps<typeof Feather>['name']> = {
  expense: 'file-text',
  settlement: 'credit-card',
  friend_request: 'user-plus',
  friend_accepted: 'user-check',
};

/** Mọi thông báo đã nhận, kể cả khi tắt push. Thông báo mới có nền vàng và chữ "Mới". */
export function NotificationsScreen() {
  const router = useRouter();
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const { loading, error, run } = useAsyncAction();

  const loadPage = useCallback(
    (from: string | null) =>
      run(async () => {
        const page = await container.notification.open.execute(from);
        setItems((prev) => (from && prev ? [...prev, ...page.items] : page.items));
        setCursor(page.nextCursor);
      }),
    [run],
  );
  useFocusEffect(
    useCallback(() => {
      void loadPage(null);
    }, [loadPage]),
  );

  return (
    <Screen
      header={<TopBar title="Thông báo" />}
      refreshing={loading && !!items}
      onRefresh={() => void loadPage(null)}
    >
      <ErrorText message={error} onRetry={() => void loadPage(null)} />
      {!items && loading ? <SkeletonList /> : null}
      {items?.length === 0 ? (
        <EmptyState
          mood="history"
          title="Chưa có thông báo"
          message="Khoản chi mới, lần chuyển tiền và lời mời kết bạn sẽ hiện ở đây."
        />
      ) : null}
      <View style={styles.list}>
        {items?.map((n) => {
          const route = routeForPush(n.data);
          const isNew = !n.readAt;
          return (
            <Card
              key={n.id}
              tone={isNew ? 'accent' : 'surface'}
              onPress={route ? () => router.push(route) : undefined}
            >
              <View style={styles.row}>
                <IconTile tone={isNew ? 'accent' : 'subtle'}>
                  <Feather name={icons[n.data.type ?? ''] ?? 'bell'} size={20} color={colors.ink} />
                </IconTile>
                <View style={styles.text}>
                  <AppText variant="bodyStrong">{n.title}</AppText>
                  <AppText variant="body">{n.body}</AppText>
                  <AppText variant="caption" color={colors.textSecondary}>
                    {isNew ? 'Mới · ' : ''}
                    {timeAgo(n.createdAt)}
                  </AppText>
                </View>
              </View>
            </Card>
          );
        })}
      </View>
      {cursor ? (
        <Button
          variant="secondary"
          title="Xem cũ hơn"
          loading={loading}
          onPress={() => void loadPage(cursor)}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.sm },
  row: { flexDirection: 'row', gap: space.md },
  text: { flex: 1, gap: 2 },
});
