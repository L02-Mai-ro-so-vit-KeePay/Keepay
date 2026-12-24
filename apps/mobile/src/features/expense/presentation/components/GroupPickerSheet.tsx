import { useCallback, useEffect, useState } from 'react';
import { container } from '@/core/di/container';
import type { Group } from '@/features/group/domain/entities/Group';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { EmptyState } from '@/shared/components/EmptyState';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { SkeletonList } from '@/shared/components/Skeleton';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';

interface Props {
  visible: boolean;
  onClose: () => void;
  onPick: (groupId: string) => void;
  onCreateGroup: () => void;
}

/** Nút "+" ở thanh dưới: chọn nhóm trước, rồi mới vào màn ghi khoản chi. */
export function GroupPickerSheet({ visible, onClose, onPick, onCreateGroup }: Props) {
  const [groups, setGroups] = useState<Group[] | null>(null);
  const { loading, error, run } = useAsyncAction();

  const reload = useCallback(
    () => run(async () => setGroups(await container.group.listOpen.execute())),
    [run],
  );
  useEffect(() => {
    if (visible) void reload();
  }, [visible, reload]);

  return (
    <Sheet visible={visible} onClose={onClose} title="Ghi khoản chi cho nhóm nào?">
      <ErrorText message={error} onRetry={() => void reload()} />
      {loading && !groups ? <SkeletonList count={2} /> : null}
      {groups && groups.length === 0 ? (
        <EmptyState mood="nogroup" title="Bạn chưa có nhóm nào" />
      ) : null}
      {groups?.map((g) => (
        <ListRow
          key={g.id}
          leading={<Avatar kind="group" id={g.id} name={g.name} />}
          title={g.name}
          subtitle={`${g.memberIds.length} người`}
          onPress={() => onPick(g.id)}
        />
      ))}
      <Button title="Tạo nhóm mới" variant="secondary" icon="plus" onPress={onCreateGroup} />
    </Sheet>
  );
}
