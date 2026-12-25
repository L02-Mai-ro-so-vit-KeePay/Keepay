import { useState } from 'react';
import {
  CancelReportSheet,
  type CancelTarget,
} from '@/features/settlement/presentation/components/CancelReportSheet';
import {
  ReminderSheet,
  type ReminderTarget,
} from '@/features/settlement/presentation/components/ReminderSheet';
import { RespondActions } from '@/features/settlement/presentation/components/RespondActions';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { Disclosure } from '@/shared/components/Disclosure';
import { EmptyState } from '@/shared/components/EmptyState';
import { FromTo } from '@/shared/components/FromTo';
import { ListRow } from '@/shared/components/ListRow';
import { SectionHeader } from '@/shared/components/SectionHeader';
import { colors } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { timeAgo } from '@/shared/utils/timeAgo';
import { useAppRouter } from '@/shared/hooks/useAppRouter';
import type { Balances } from '../../domain/entities/Group';
import { mineFirst } from '../../domain/myBalance';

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
  const router = useAppRouter();
  const [cancelling, setCancelling] = useState<CancelTarget | null>(null);
  const [remind, setRemind] = useState<ReminderTarget | null>(null);
  const who = (id: string) => (id === meId ? 'Bạn' : nameOf(id));

  return (
    <>
      {balances.pending.length > 0 ? (
        <>
          <SectionHeader title="Chờ xác nhận" />
          {balances.pending.map((p) => (
            <Card key={p.id} tone={p.toUserId === meId ? 'accent' : 'surface'}>
              <ListRow
                leading={<Avatar id={p.fromUserId} name={nameOf(p.fromUserId)} />}
                title={`${who(p.fromUserId)} báo đã chuyển cho ${p.toUserId === meId ? 'bạn' : nameOf(p.toUserId)}`}
                subtitle={`${formatCurrency(p.amount)}, ${timeAgo(p.createdAt).toLowerCase()}`}
                trailing={
                  p.fromUserId === meId ? (
                    <Button
                      compact
                      variant="ghost"
                      title="Huỷ"
                      onPress={() =>
                        setCancelling({
                          settlementId: p.id,
                          amount: p.amount,
                          recipientName: nameOf(p.toUserId),
                        })
                      }
                    />
                  ) : undefined
                }
              />
              {p.toUserId === meId ? (
                <RespondActions
                  groupId={groupId}
                  settlementId={p.id}
                  fromName={nameOf(p.fromUserId)}
                  amount={p.amount}
                  onDone={onChanged}
                />
              ) : null}
            </Card>
          ))}
        </>
      ) : null}

      <SectionHeader title="Ai nợ ai" />
      {balances.payable.length === 0 ? (
        balances.pending.length > 0 ? (
          <EmptyState
            mood="wait"
            title="Không còn khoản cần chuyển"
            message="Chỉ còn chờ người nhận xác nhận."
          />
        ) : (
          <EmptyState mood="settled" title="Mọi người đã huề" message="Không còn ai nợ ai." />
        )
      ) : (
        <Card>
          {mineFirst(balances.payable, meId).map((d) => (
            <ListRow
              key={`${d.fromUserId}-${d.toUserId}`}
              leading={<Avatar id={d.fromUserId} name={nameOf(d.fromUserId)} />}
              title={<FromTo from={who(d.fromUserId)} to={who(d.toUserId)} />}
              subtitle={formatCurrency(d.amount)}
              trailing={
                d.fromUserId === meId ? (
                  <Button
                    compact
                    variant="action"
                    title="Trả ngay"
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
                        groupId,
                      })
                    }
                  />
                ) : undefined
              }
            />
          ))}
        </Card>
      )}
      <Disclosure title="Cách tính công nợ">
        <AppText variant="caption" color={colors.textSecondary}>
          Công nợ đã được bù trừ để mỗi người chuyển ít lần nhất. Danh sách này đã trừ các lần
          chuyển đang chờ; nếu người nhận báo chưa nhận, khoản nợ sẽ hiện lại.
        </AppText>
      </Disclosure>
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
