import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { useGuideSeen } from '@/core/storage/guidesSeen';
import { FirstGuide } from '@/features/guide/presentation/components/FirstGuide';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { ErrorText } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { Tam } from '@/shared/components/Tam';
import { showToast } from '@/shared/components/Toast';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { hapticSuccess } from '@/shared/motion/haptics';
import { colors, space } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { ReminderMessage } from './ReminderMessage';
import { ReminderPreview } from './ReminderPreview';

export interface ReminderTarget {
  userId: string;
  name: string;
  /** Số ở tab Công nợ, cũng là số trên link web và trang chủ của người nợ. */
  amount: number;
  groupId: string;
  groupName: string;
  /** Chỉ có khi cả số nợ là của đúng một khoản chi. */
  expenseId?: string;
  expenseName?: string;
}

interface Props {
  target: ReminderTarget | null;
  onClose: () => void;
}

/** "Nhắc khéo": nhờ KeePay nhắc (không nêu tên người bấm), hoặc tự nhắn qua app chat. */
export function ReminderSheet({ target, onClose }: Props) {
  const [writing, setWriting] = useState(false);
  /** Lần đầu thì chiếu hướng dẫn xong mới mở bảng, vì hai Modal chồng nhau sẽ che mất video. */
  const guided = useGuideSeen('remind');
  useEffect(() => {
    if (target) setWriting(false);
  }, [target]);

  return (
    <>
      {target ? <FirstGuide id="remind" /> : null}
      <Sheet
        visible={!!target && guided}
        onClose={onClose}
        onBack={writing ? () => setWriting(false) : undefined}
        title={writing ? `Tự nhắn cho ${target?.name ?? ''}` : undefined}
      >
        {target && writing ? <ReminderMessage target={target} onSent={onClose} /> : null}
        {target && !writing ? (
          <AskKeePay target={target} onSent={onClose} onWrite={() => setWriting(true)} />
        ) : null}
      </Sheet>
    </>
  );
}

function AskKeePay({
  target,
  onSent,
  onWrite,
}: {
  target: ReminderTarget;
  onSent: () => void;
  onWrite: () => void;
}) {
  const send = useAsyncAction();
  const remind = async () => {
    const { groupId, userId, expenseId, name } = target;
    if (!(await send.run(() => container.settlement.remind.execute(groupId, userId, expenseId))))
      return;
    hapticSuccess();
    showToast(`KeePay đã nhắc ${name}`);
    onSent();
  };
  return (
    <>
      <View style={styles.row}>
        <Avatar id={target.userId} name={target.name} />
        <View style={styles.flex}>
          <AppText variant="h2" numberOfLines={2}>
            Nhắc khéo {target.name}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
            {target.expenseName ?? target.groupName}, {formatCurrency(target.amount)}
          </AppText>
        </View>
        <Tam mood="remind" size={64} />
      </View>
      <ReminderPreview
        name={target.name}
        amount={target.amount}
        groupName={target.groupName}
        expense={target.expenseName}
      />
      <ErrorText message={send.error} />
      <Button
        icon="bell"
        title="Nhờ KeePay nhắc"
        loading={send.loading}
        onPress={() => void remind()}
      />
      <AppText variant="caption" color={colors.textSecondary} align="center">
        Lời nhắc đứng tên KeePay, không ghi là bạn nhắc.
      </AppText>
      <Button variant="secondary" title="Tự nhắn qua Zalo, Messenger" onPress={onWrite} />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
