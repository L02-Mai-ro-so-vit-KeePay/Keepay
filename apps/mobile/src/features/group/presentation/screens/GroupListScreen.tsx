import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/core/store/hooks';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { SkeletonList } from '@/shared/components/Skeleton';
import { fetchGroups } from '../../store/groupSlice';

export function GroupListScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { items, status, error } = useAppSelector((s) => s.groups);

  useFocusEffect(
    useCallback(() => {
      void dispatch(fetchGroups());
    }, [dispatch]),
  );

  const firstLoad = status === 'loading' && items.length === 0;
  return (
    <Screen
      tabBarSpace
      refreshing={status === 'loading' && items.length > 0}
      onRefresh={() => void dispatch(fetchGroups())}
    >
      <AppText variant="h1">Nhóm của bạn</AppText>
      <ErrorText message={error} />
      {firstLoad ? <SkeletonList /> : null}
      {!firstLoad && items.length === 0 ? (
        <EmptyState
          icon="users"
          title="Chưa có nhóm nào"
          message="Tạo nhóm đầu tiên để bắt đầu chia tiền với bạn bè."
        />
      ) : null}
      {items.length > 0 ? (
        <Card>
          {items.map((g) => (
            <ListRow
              key={g.id}
              leading={<Avatar id={g.id} name={g.name} />}
              title={g.name}
              subtitle={`${g.memberIds.length} thành viên`}
              onPress={() => router.push(`/group/${g.id}`)}
            />
          ))}
        </Card>
      ) : null}
      <Button title="Tạo nhóm mới" icon="plus" onPress={() => router.push('/group/create')} />
    </Screen>
  );
}
