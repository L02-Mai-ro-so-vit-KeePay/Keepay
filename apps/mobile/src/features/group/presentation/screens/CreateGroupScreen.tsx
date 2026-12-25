import { useCallback, useEffect, useState } from 'react';
import { container } from '@/core/di/container';
import { FirstGuide } from '@/features/guide/presentation/components/FirstGuide';
import type { Friend } from '@/features/friend/domain/entities/Friend';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { SectionHeader } from '@/shared/components/SectionHeader';
import { SelectMark } from '@/shared/components/SelectMark';
import { Sheet } from '@/shared/components/Sheet';
import { SkeletonList } from '@/shared/components/Skeleton';
import { TextField } from '@/shared/components/TextField';
import { TopBar } from '@/shared/components/TopBar';
import { useBackHandler } from '@/shared/hooks/useBackHandler';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors } from '@/shared/theme';
import { useAppRouter } from '@/shared/hooks/useAppRouter';

/** Nhóm chỉ gồm bạn bè (người lạ cần kết bạn trước), như thiết kế 47. */
export function CreateGroupScreen() {
  const router = useAppRouter();
  const [discarding, setDiscarding] = useState(false);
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

  const back = () => (name.trim() ? setDiscarding(true) : router.back());
  useBackHandler(back);

  return (
    <Screen
      header={<TopBar title="Tạo nhóm" onBack={back} />}
      footer={
        <Button
          title={selected.length ? `Tạo nhóm với ${selected.length} bạn` : 'Tạo nhóm'}
          disabled={!name.trim()}
          loading={create.loading}
          onPress={() => void submit()}
        />
      }
    >
      <FirstGuide id="split" />
      <TextField
        label="Tên nhóm"
        value={name}
        onChangeText={setName}
        maxLength={80}
        placeholder="VD: Đà Lạt cuối tuần"
      />
      <ErrorText
        message={load.error ?? create.error}
        onRetry={load.error ? () => reload() : undefined}
      />
      <SectionHeader title="Chọn bạn bè" />
      {!friends && load.loading ? <SkeletonList /> : null}
      {friends && friends.length === 0 ? (
        <>
          <EmptyState
            mood="nofriend"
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
                trailing={<SelectMark on={on} />}
              />
            );
          })}
        </Card>
      ) : null}
      <AppText variant="caption" color={colors.textSecondary}>
        Bạn luôn là thành viên của nhóm mình tạo.
      </AppText>
      <Sheet visible={discarding} onClose={() => setDiscarding(false)} title="Bỏ nhóm đang tạo?">
        <Button title="Tạo tiếp" onPress={() => setDiscarding(false)} />
        <Button
          variant="danger"
          title="Bỏ"
          onPress={() => {
            setDiscarding(false);
            router.back();
          }}
        />
      </Sheet>
    </Screen>
  );
}
