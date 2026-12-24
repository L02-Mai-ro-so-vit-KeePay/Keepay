import { useEffect, useState } from 'react';
import { container } from '@/core/di/container';
import type { Friend } from '@/features/friend/domain/entities/Friend';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { EmptyState } from '@/shared/components/EmptyState';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { SkeletonList } from '@/shared/components/Skeleton';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';

interface Props {
  groupId: string;
  memberIds: string[];
  visible: boolean;
  onClose: () => void;
  onAdded: () => void;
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
  const { loading, error, run } = useAsyncAction();

  useEffect(() => {
    if (visible) void run(async () => setFriends(await container.friend.list.execute()));
  }, [visible, run]);

  const candidates = (friends ?? []).filter((f) => !memberIds.includes(f.id));
  const add = async (id: string) => {
    const ok = await run(() => container.group.addMember.execute(groupId, id));
    if (ok) onAdded();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Thêm bạn vào nhóm">
      <ErrorText message={error} />
      {!friends && loading ? <SkeletonList count={2} /> : null}
      {friends && candidates.length === 0 ? (
        <EmptyState icon="user-plus" title="Mọi người bạn đều đã trong nhóm" />
      ) : null}
      {candidates.map((f) => (
        <ListRow
          key={f.id}
          leading={<Avatar id={f.id} name={f.displayName} />}
          title={f.displayName}
          subtitle={f.phone}
          trailing={
            <Button compact title="Thêm" loading={loading} onPress={() => void add(f.id)} />
          }
        />
      ))}
      <Button title="Mời bạn mới" variant="secondary" icon="user-plus" onPress={onInviteFriends} />
    </Sheet>
  );
}
