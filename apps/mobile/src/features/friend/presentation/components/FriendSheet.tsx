import { useEffect, useState } from 'react';
import { container } from '@/core/di/container';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import type { Friend } from '../../domain/entities/Friend';
import type { FriendDebt, FriendDebtGroup } from '../../domain/entities/FriendDebt';

interface Props {
  friend: Friend | null;
  debt?: FriendDebt;
  onClose: () => void;
  onOpenGroup: (group: FriendDebtGroup) => void;
  /** Trả nếu tôi nợ, nhắc nếu bạn ấy nợ. */
  onSettle: (friend: Friend, group: FriendDebtGroup) => void;
  onUnfriended: (friend: Friend) => void;
}

/** Công nợ với một người theo từng nhóm, và huỷ kết bạn. */
export function FriendSheet({ friend, debt, onClose, onOpenGroup, onSettle, onUnfriended }: Props) {
  const [confirming, setConfirming] = useState(false);
  const remove = useAsyncAction();
  useEffect(() => setConfirming(false), [friend]);
  if (!friend) return null;

  const unfriend = async () => {
    const ok = await remove.run(() =>
      container.friend.unfriend.execute(friend.id).then(() => true),
    );
    if (ok) onUnfriended(friend);
  };

  if (confirming)
    return (
      <Sheet visible onClose={onClose} title={`Huỷ kết bạn với ${friend.displayName}?`}>
        <AppText variant="body" color={colors.textSecondary}>
          Nhóm chung và các khoản nợ vẫn giữ nguyên. Muốn thêm nhau vào nhóm mới thì phải kết bạn
          lại.
        </AppText>
        <ErrorText message={remove.error} />
        <Button
          variant="danger"
          title="Huỷ kết bạn"
          loading={remove.loading}
          onPress={() => void unfriend()}
        />
        <Button title="Giữ bạn bè" onPress={() => setConfirming(false)} />
      </Sheet>
    );
  return (
    <Sheet visible onClose={onClose} title={friend.displayName}>
      <AppText variant="body" color={colors.textSecondary}>
        {friend.phone}
      </AppText>
      {debt?.groups.map((g) => (
        <Card key={g.groupId}>
          <ListRow
            title={g.groupName}
            subtitle="Chạm để xem nhóm"
            amount={g.amount}
            amountCaption={g.amount < 0 ? 'Bạn nợ' : 'Nợ bạn'}
            onPress={() => onOpenGroup(g)}
          />
          <Button
            variant={g.amount < 0 ? 'action' : 'accent'}
            title={
              g.amount < 0 ? `Trả ${formatCurrency(-g.amount)}` : `Nhắc khéo ${friend.displayName}`
            }
            onPress={() => onSettle(friend, g)}
          />
        </Card>
      ))}
      <Button compact variant="danger" title="Huỷ kết bạn" onPress={() => setConfirming(true)} />
    </Sheet>
  );
}
