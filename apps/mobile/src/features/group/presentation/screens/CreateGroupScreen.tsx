import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { container } from '@/core/di/container';
import type { Friend } from '@/features/friend/domain/entities/Friend';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { SectionHeader } from '@/shared/components/SectionHeader';
import { SkeletonList } from '@/shared/components/Skeleton';
import { TextField } from '@/shared/components/TextField';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors } from '@/shared/theme';

/** Nhóm chỉ gồm bạn bè (người lạ cần kết bạn trước), như thiết kế 47. */
export function CreateGroupScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [friends, setFriends] = useState<Friend[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const load = useAsyncAction();
  const create = useAsyncAction();
  const runLoad = load.run;

  const reload = useCallback(
    () => runLoad(async () => setFriends(await container.friend.list.execute())),
    [runLoad],
  );
  useEffect(() => {
    void reload();
  }, [reload]);

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const submit = async () => {
    const group = await create.run(() =>
      container.group.create.execute({ name, memberIds: selected }),
    );
    if (group) router.replace(`/group/${group.id}`);
  };

  return (
    <Screen
      header={<TopBar title="Tạo nhóm" />}
      footer={
        <Button
          title={selected.length ? `Tạo nhóm với ${selected.length} bạn` : 'Tạo nhóm'}
          loading={create.loading}
          onPress={() => void submit()}
        />
      }
    >
      <TextField
        label="Tên nhóm"
        value={name}
        onChangeText={setName}
        placeholder="VD: Đà Lạt cuối tuần"
      />
      <ErrorText
        message={load.error ?? create.error}
        onRetry={load.error ? () => void reload() : undefined}
      />
      <SectionHeader title="Chọn bạn bè" />
      {!friends && load.loading ? <SkeletonList /> : null}
      {friends && friends.length === 0 ? (
        <>
          <EmptyState
            icon="user-plus"
            title="Bạn chưa có bạn bè nào"
            message="Kết bạn trước để thêm vào nhóm. Vẫn có thể tạo nhóm rồi thêm sau."
          />
          <Button
            variant="secondary"
            title="Mời bạn bè"
            onPress={() => router.push('/friends/my-qr')}
          />
        </>
      ) : null}
      {friends && friends.length > 0 ? (
        <Card>
          {friends.map((f) => {
            const on = selected.includes(f.id);
            return (
              <ListRow
                key={f.id}
                leading={<Avatar id={f.id} name={f.displayName} />}
                title={f.displayName}
                subtitle={f.phone}
                onPress={() => toggle(f.id)}
                trailing={
                  <Feather
                    accessibilityLabel={on ? 'Đã chọn' : 'Chưa chọn'}
                    name={on ? 'check-circle' : 'circle'}
                    size={24}
                    color={on ? colors.brand : colors.disabled}
                  />
                }
              />
            );
          })}
        </Card>
      ) : null}
      <AppText variant="caption" color={colors.textSecondary}>
        Bạn luôn là thành viên của nhóm mình tạo.
      </AppText>
    </Screen>
  );
}
