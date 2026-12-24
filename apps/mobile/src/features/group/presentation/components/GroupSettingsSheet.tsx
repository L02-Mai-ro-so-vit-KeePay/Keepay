import { Feather } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { container } from '@/core/di/container';
import { AppText } from '@/shared/components/AppText';
import { Banner } from '@/shared/components/Banner';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { IconTile } from '@/shared/components/IconTile';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { TextField } from '@/shared/components/TextField';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import type { Balances, GroupDetail } from '../../domain/entities/Group';
import { canArchive, leaveBlocker, type LeaveBlocker } from '../../domain/membership';

type Step = 'menu' | 'rename' | 'archive' | 'leave';

interface Props {
  group: GroupDetail;
  balances: Balances;
  meId: string;
  visible: boolean;
  onClose: () => void;
  onAddMembers: () => void;
  onShowDebts: () => void;
  onRenamed: () => void;
  onArchived: () => void;
  onLeft: () => void;
}

const blockerText = (b: LeaveBlocker) =>
  b.kind === 'pending'
    ? 'Còn lần chuyển đang chờ xác nhận'
    : b.kind === 'owes'
      ? `Bạn còn cần trả ${formatCurrency(b.amount)}`
      : `Bạn còn được nhận ${formatCurrency(b.amount)}`;

/** Tuỳ chọn nhóm (thiết kế 50): đổi tên, thêm người, lưu trữ hoặc rời nhóm khi đã huề. */
export function GroupSettingsSheet({
  group,
  balances,
  meId,
  visible,
  onClose,
  onAddMembers,
  onShowDebts,
  onRenamed,
  onArchived,
  onLeft,
}: Props) {
  const [step, setStep] = useState<Step>('menu');
  const [name, setName] = useState(group.name);
  const rename = useAsyncAction();
  const archive = useAsyncAction();
  const leave = useAsyncAction();
  const blocker = leaveBlocker(balances, meId);
  const isLastMember = group.members.length === 1;

  useEffect(() => {
    if (!visible) return;
    setStep('menu');
    setName(group.name);
  }, [visible, group.name]);

  const submitName = async () => {
    const ok = await rename.run(() => container.group.rename.execute(group.id, name));
    if (ok) onRenamed();
  };
  const submitArchive = async () => {
    const ok = await archive.run(() => container.group.setArchived.execute(group.id, true));
    if (ok) onArchived();
  };
  const submitLeave = async () => {
    const ok = await leave.run(async () => {
      await container.group.leave.execute(group.id);
      return true;
    });
    if (ok) onLeft();
  };

  if (step === 'rename')
    return (
      <Sheet
        visible={visible}
        onClose={onClose}
        onBack={() => setStep('menu')}
        title="Đổi tên nhóm"
      >
        <TextField
          label="Tên nhóm"
          value={name}
          onChangeText={setName}
          maxLength={80}
          autoFocus
          onSubmitEditing={() => void submitName()}
        />
        <ErrorText message={rename.error} />
        <Button
          title="Lưu tên mới"
          loading={rename.loading}
          disabled={!name.trim() || name.trim() === group.name}
          onPress={() => void submitName()}
        />
      </Sheet>
    );

  if (step === 'archive')
    return (
      <Sheet
        visible={visible}
        onClose={onClose}
        onBack={() => setStep('menu')}
        title={`Lưu trữ nhóm “${group.name}”?`}
      >
        <AppText variant="body" color={colors.textSecondary}>
          Nhóm chuyển xuống mục Đã lưu trữ của mọi thành viên và chỉ còn xem được. Ai trong nhóm
          cũng mở lại được để ghi tiếp.
        </AppText>
        {canArchive(balances) ? (
          <>
            <ErrorText message={archive.error} />
            <Button
              icon="archive"
              title="Lưu trữ nhóm"
              loading={archive.loading}
              onPress={() => void submitArchive()}
            />
          </>
        ) : (
          <>
            <Banner
              tone="warning"
              message="Trong nhóm còn khoản nợ hoặc lần chuyển đang chờ. Mọi người trả xong hết thì mới lưu trữ được."
            />
            <Button variant="secondary" title="Xem công nợ" onPress={onShowDebts} />
          </>
        )}
      </Sheet>
    );

  if (step === 'leave')
    return (
      <Sheet
        visible={visible}
        onClose={onClose}
        onBack={() => setStep('menu')}
        title={`Rời nhóm “${group.name}”?`}
      >
        <AppText variant="body" color={colors.textSecondary}>
          {isLastMember
            ? 'Bạn là người cuối cùng. Sau khi rời, không ai mở lại được nhóm và lịch sử của nhóm.'
            : 'Bạn sẽ không xem được nhóm này nữa. Lịch sử vẫn giữ tên bạn, và bạn của bạn trong nhóm có thể thêm bạn lại.'}
        </AppText>
        <ErrorText message={leave.error} />
        <Button title="Ở lại" onPress={onClose} />
        <Button
          variant="danger"
          icon="log-out"
          title="Rời nhóm"
          loading={leave.loading}
          onPress={() => void submitLeave()}
        />
      </Sheet>
    );

  const chevron = <Feather name="chevron-right" size={20} color={colors.textSecondary} />;
  return (
    <Sheet visible={visible} onClose={onClose} title={group.name}>
      <Card onPress={() => setStep('rename')} accessibilityLabel="Đổi tên nhóm">
        <ListRow
          leading={
            <IconTile tone="positive">
              <Feather name="edit-2" size={20} color={colors.ink} />
            </IconTile>
          }
          title="Đổi tên nhóm"
          trailing={chevron}
        />
      </Card>
      {group.archivedAt ? null : (
        <>
          <Card onPress={onAddMembers} accessibilityLabel="Thêm thành viên">
            <ListRow
              leading={
                <IconTile tone="positive">
                  <Feather name="user-plus" size={20} color={colors.ink} />
                </IconTile>
              }
              title="Thêm thành viên"
              trailing={chevron}
            />
          </Card>
          <Card onPress={() => setStep('archive')} accessibilityLabel="Lưu trữ nhóm">
            <ListRow
              leading={
                <IconTile tone="positive">
                  <Feather name="archive" size={20} color={colors.ink} />
                </IconTile>
              }
              title="Lưu trữ nhóm"
              trailing={chevron}
            />
          </Card>
        </>
      )}
      {blocker ? (
        <Card tone="negative">
          <ListRow
            leading={
              <IconTile tone="subtle">
                <Feather name="lock" size={20} color={colors.textSecondary} />
              </IconTile>
            }
            title="Chưa rời nhóm được"
            trailing={<Button compact variant="secondary" title="Xem" onPress={onShowDebts} />}
          />
          <AppText variant="caption" color={colors.negative}>
            {blockerText(blocker)}. Xong hết thì bạn mới rời được.
          </AppText>
        </Card>
      ) : (
        <Card onPress={() => setStep('leave')} accessibilityLabel="Rời nhóm">
          <ListRow
            leading={
              <IconTile tone="negative">
                <Feather name="log-out" size={20} color={colors.negative} />
              </IconTile>
            }
            title="Rời nhóm"
            trailing={chevron}
          />
        </Card>
      )}
    </Sheet>
  );
}
