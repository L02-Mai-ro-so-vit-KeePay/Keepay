import { useEffect, useState } from 'react';
import { container } from '@/core/di/container';
import type { Friend } from '@/features/friend/domain/entities/Friend';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { EmptyState } from '@/shared/components/EmptyState';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText } from '@/shared/components/Screen';
import { SelectMark } from '@/shared/components/SelectMark';
import { Sheet } from '@/shared/components/Sheet';
import { SkeletonList } from '@/shared/components/Skeleton';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';

interface Props {
  groupId: string;
  memberIds: string[];
  visible: boolean;
  onClose: () => void;
  onAdded: (count: number) => void;
  onInviteFriends: () => void;
}

/** Chỉ bạn bè chưa ở trong nhóm mới hiện ra để thêm. */
export function AddMembersSheet({
  groupId,
  memberIds,
  visible,
  onClose,
  onAdded,
  onInviteFriends,
}: Props) {
  const [friends, setFriends] = useState<Friend[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const { loading, error, run } = useAsyncAction();
  const add = useAsyncAction();

  useEffect(() => {
    if (!visible) return;
    setSelected([]);
    void run(async () => setFriends(await container.friend.list.execute()));
  }, [visible, run]);

  const candidates = (friends ?? []).filter((f) => !memberIds.includes(f.id));
  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const submit = async () => {
    const ok = await add.run(async () => {
      for (const id of selected) {
        await container.group.addMember.execute(groupId, id);
        // Lỗi giữa chừng thì bấm lại chỉ thêm những người còn thiếu.
        setSelected((s) => s.filter((x) => x !== id));
      }
      return true;
    });
    if (ok) onAdded(selected.length);
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Thêm bạn vào nhóm">
      <ErrorText message={error ?? add.error} />
      {!friends && loading ? <SkeletonList count={2} /> : null}
      {friends && candidates.length === 0 ? (
        <EmptyState mood="idle" title="Mọi người bạn đều đã trong nhóm" />
      ) : null}
      {candidates.map((f) => (
        <ListRow
          key={f.id}
          leading={<Avatar id={f.id} name={f.displayName} />}
          title={f.displayName}
          subtitle={f.phone}
          trailing={<SelectMark on={selected.includes(f.id)} />}
          onPress={() => toggle(f.id)}
        />
      ))}
      {candidates.length > 0 ? (
        <Button
          title={selected.length > 0 ? `Thêm ${selected.length} bạn` : 'Chọn bạn để thêm'}
          disabled={selected.length === 0}
          loading={add.loading}
          onPress={() => void submit()}
        />
      ) : null}
      <Button title="Mời bạn mới" variant="secondary" icon="user-plus" onPress={onInviteFriends} />
    </Sheet>
  );
}
