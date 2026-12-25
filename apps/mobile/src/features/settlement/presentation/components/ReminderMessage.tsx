import type { BankAccountInput } from '@keepay/shared';
import { useEffect, useState } from 'react';
import { Share, StyleSheet, Switch, View } from 'react-native';
import { container } from '@/core/di/container';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { Chip, ChipGroup } from '@/shared/components/Chip';
import { ErrorText } from '@/shared/components/Screen';
import { Skeleton } from '@/shared/components/Skeleton';
import { TextField } from '@/shared/components/TextField';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, space } from '@/shared/theme';
import { shortDate } from '@/shared/utils/timeAgo';
import type { DebtLink } from '../../domain/entities/DebtLink';
import { composeReminder, reminderTones } from '../../domain/reminder';
import type { ReminderTarget } from './ReminderSheet';

const MAX_LENGTH = 300;

/** Bước tự nhắn: chọn giọng, sửa lời, chọn thứ gửi kèm rồi chia sẻ qua app chat. */
export function ReminderMessage({
  target,
  onSent,
}: {
  target: ReminderTarget;
  onSent: () => void;
}) {
  const { groupId, userId } = target;
  const [tones] = useState(() =>
    reminderTones(target.amount, target.expenseName ?? target.groupName),
  );
  const [tone, setTone] = useState(tones[0]!);
  const [text, setText] = useState(tone.text);
  const [withLink, setWithLink] = useState(true);
  /** Link đã có mã QR nên không bật sẵn số tài khoản. */
  const [withBank, setWithBank] = useState(false);
  const [bank, setBank] = useState<BankAccountInput | null>(null);
  const [link, setLink] = useState<DebtLink | null>(null);
  const load = useAsyncAction();
  const send = useAsyncAction();
  const turnOff = useAsyncAction();

  useEffect(() => {
    void load.run(async () => {
      const [profile, current] = await Promise.all([
        container.profile.get.execute(),
        container.settlement.findDebtLink.execute(groupId, userId),
      ]);
      setBank(profile.bankAccount);
      setLink(current);
    });
  }, [groupId, userId, load.run]);

  const share = async () => {
    const sent = await send.run(async () => {
      const sending = withLink
        ? await container.settlement.createDebtLink.execute(groupId, userId)
        : null;
      return Share.share({
        message: composeReminder(text, withBank ? bank : null, sending?.url ?? null),
      });
    });
    if (sent) onSent();
  };
  const turnOffLink = async () => {
    if (!(await turnOff.run(() => container.settlement.removeDebtLink.execute(groupId, userId))))
      return;
    setLink(null);
    setWithLink(false);
  };

  return (
    <>
      <ChipGroup>
        {tones.map((t) => (
          <Chip
            key={t.id}
            label={t.label}
            selected={t.id === tone.id}
            onPress={() => {
              setTone(t);
              setText(t.text);
            }}
          />
        ))}
      </ChipGroup>
      <TextField
        label="Lời nhắn, sửa được"
        value={text}
        onChangeText={setText}
        multiline
        maxLength={MAX_LENGTH}
      />
      <View>
        <View style={styles.row}>
          <View style={styles.flex}>
            <AppText variant="bodyStrong">Gửi kèm link xem nợ</AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Có số tiền và mã QR. Ai có link cũng thấy số tài khoản của bạn.
            </AppText>
          </View>
          <Switch
            accessibilityLabel="Gửi kèm link xem nợ"
            value={withLink}
            onValueChange={setWithLink}
            trackColor={{ true: colors.brand, false: colors.disabled }}
            thumbColor={colors.paper}
          />
        </View>
        {link ? (
          <View style={styles.row}>
            <AppText variant="caption" color={colors.textSecondary} style={styles.flex}>
              Link đã gửi còn mở được tới {shortDate(link.expiresAt)}
            </AppText>
            <Button
              compact
              variant="danger"
              title="Tắt link"
              loading={turnOff.loading}
              disabled={send.loading}
              onPress={() => void turnOffLink()}
            />
          </View>
        ) : null}
      </View>
      {load.loading ? (
        <Skeleton height={48} />
      ) : bank ? (
        <View style={styles.row}>
          <View style={styles.flex}>
            <AppText variant="bodyStrong">Gửi kèm số tài khoản</AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              {bank.accountNumber}, {bank.accountHolder}
            </AppText>
          </View>
          <Switch
            accessibilityLabel="Gửi kèm số tài khoản"
            value={withBank}
            onValueChange={setWithBank}
            trackColor={{ true: colors.brand, false: colors.disabled }}
            thumbColor={colors.paper}
          />
        </View>
      ) : null}
      <ErrorText message={load.error ?? send.error ?? turnOff.error} />
      <Button
        icon="send"
        title="Chọn app để gửi"
        loading={send.loading}
        disabled={load.loading || turnOff.loading || !text.trim()}
        onPress={() => void share()}
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
