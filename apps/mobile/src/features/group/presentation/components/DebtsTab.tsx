import { useRouter } from 'expo-router';
import { useState } from 'react';
import { container } from '@/core/di/container';
import { receivedRoute } from '@/features/settlement/domain/receivedRoute';
import {
  CancelReportSheet,
  type CancelTarget,
} from '@/features/settlement/presentation/components/CancelReportSheet';
import {
  ReminderSheet,
  type ReminderTarget,
} from '@/features/settlement/presentation/components/ReminderSheet';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText } from '@/shared/components/Screen';
import { SectionHeader } from '@/shared/components/SectionHeader';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { showToast } from '@/shared/components/Toast';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { hapticSuccess } from '@/shared/motion/haptics';
import { colors } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { timeAgo } from '@/shared/utils/timeAgo';
import type { Balances } from '../../domain/entities/Group';

interface Props {
  groupId: string;
  groupName: string;
  meId: string;
  balances: Balances;
  nameOf: (id: string) => string;
  onChanged: () => void;
}

/** Công nợ đã rút gọn + các lần trả đang chờ người nhận xác nhận. */
export function DebtsTab({ groupId, groupName, meId, balances, nameOf, onChanged }: Props) {
  const router = useRouter();
  const [cancelling, setCancelling] = useState<CancelTarget | null>(null);
  const [remind, setRemind] = useState<ReminderTarget | null>(null);
  const { loading, error, run } = useAsyncAction();
  const who = (id: string) => (id === meId ? 'Bạn' : nameOf(id));

  const respond = async (settlementId: string, action: 'confirm' | 'reject') => {
    const done = await run(() =>
      container.settlement.respond.execute(groupId, settlementId, action),
    );
    if (!done) return;
    if (action === 'confirm') {
      hapticSuccess();
      router.push(receivedRoute(groupId, done));
    } else {
      showToast('Đã báo chưa nhận được tiền');
      onChanged();
    }
  };

  return (
    <>
      <ErrorText message={error} />
      {balances.pending.length > 0 ? (
        <>
          <SectionHeader title="Chờ xác nhận" />
          {balances.pending.map((p) => (
            <Card key={p.id} tone={p.toUserId === meId ? 'accent' : 'surface'}>
              <ListRow
                leading={<Avatar id={p.fromUserId} name={nameOf(p.fromUserId)} />}
                title={`${who(p.fromUserId)} báo đã chuyển cho ${p.toUserId === meId ? 'bạn' : nameOf(p.toUserId)}`}
                subtitle={`${formatCurrency(p.amount)} · ${timeAgo(p.createdAt)}`}
                trailing={
                  p.toUserId === meId ? undefined : p.fromUserId === meId ? (
                    <Button
                      compact
                      variant="danger"
                      title="Huỷ"
                      onPress={() =>
                        setCancelling({
                          settlementId: p.id,
                          amount: p.amount,
                          recipientName: nameOf(p.toUserId),
                        })
                      }
                    />
                  ) : (
                    <StatusBadge tone="pending" label="Đang chờ" />
                  )
                }
              />
              {p.toUserId === meId ? (
                <>
                  <Button
                    compact
                    title="Đã nhận được"
                    icon="check"
                    loading={loading}
                    onPress={() => void respond(p.id, 'confirm')}
                  />
                  <Button
                    compact
                    variant="ghost"
                    title="Chưa thấy tiền"
                    onPress={() => void respond(p.id, 'reject')}
                  />
                </>
              ) : null}
            </Card>
          ))}
        </>
      ) : null}

      <SectionHeader title="Ai nợ ai" />
      {balances.payable.length === 0 ? (
        balances.pending.length > 0 ? (
          <EmptyState
            icon="clock"
            title="Không còn khoản cần chuyển"
            message="Chỉ còn chờ người nhận xác nhận."
          />
        ) : (
          <EmptyState icon="check-circle" title="Mọi người đã huề" message="Không còn ai nợ ai." />
        )
      ) : (
        <Card>
          {balances.payable.map((d) => (
            <ListRow
              key={`${d.fromUserId}-${d.toUserId}`}
              leading={<Avatar id={d.fromUserId} name={nameOf(d.fromUserId)} />}
              title={`${who(d.fromUserId)} → ${who(d.toUserId)}`}
              subtitle={formatCurrency(d.amount)}
              trailing={
                d.fromUserId === meId ? (
                  <Button
                    compact
                    variant="action"
                    title="Trả"
                    onPress={() =>
                      router.push(
                        `/group/${groupId}/settle?toUserId=${d.toUserId}&amount=${d.amount}`,
                      )
                    }
                  />
                ) : d.toUserId === meId ? (
                  <Button
                    compact
                    variant="accent"
                    title="Nhắc khéo"
                    onPress={() =>
                      setRemind({
                        userId: d.fromUserId,
                        name: nameOf(d.fromUserId),
                        amount: d.amount,
                        about: groupName,
                      })
                    }
                  />
                ) : undefined
              }
            />
          ))}
        </Card>
      )}
      <AppText variant="caption" color={colors.textSecondary}>
        Công nợ đã được bù trừ để mỗi người chuyển ít lần nhất. Danh sách này đã trừ các lần chuyển
        đang chờ; nếu người nhận báo chưa nhận, khoản nợ sẽ hiện lại.
      </AppText>
      {balances.payable.length > 0 ? (
        <Button
          variant="secondary"
          icon="share-2"
          title="Chia sẻ tổng kết"
          onPress={() => router.push(`/group/${groupId}/share`)}
        />
      ) : null}
      <CancelReportSheet
        groupId={groupId}
        target={cancelling}
        onClose={() => setCancelling(null)}
        onCancelled={onChanged}
      />
      <ReminderSheet target={remind} onClose={() => setRemind(null)} />
    </>
  );
}
