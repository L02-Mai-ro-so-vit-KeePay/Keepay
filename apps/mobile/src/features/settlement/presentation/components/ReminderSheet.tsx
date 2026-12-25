import type { BankAccountInput } from '@keepay/shared';
import { Feather } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Share, StyleSheet, Switch, View } from 'react-native';
import { container } from '@/core/di/container';
import { useGuideSeen } from '@/core/storage/guidesSeen';
import { FirstGuide } from '@/features/guide/presentation/components/FirstGuide';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { ErrorText } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { Skeleton } from '@/shared/components/Skeleton';
import { Tam } from '@/shared/components/Tam';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, radius, space, themed } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { shortDate } from '@/shared/utils/timeAgo';
import type { DebtLink } from '../../domain/entities/DebtLink';
import { composeReminder, reminderTexts } from '../../domain/reminder';

export interface ReminderTarget {
  userId: string;
  name: string;
  amount: number;
  /** Tên khoản chi hoặc tên nhóm, điền vào lời nhắn. */
  about: string;
  /** Có thì gửi kèm được link web xem nợ của người này trong nhóm. */
  groupId?: string;
}

interface Props {
  target: ReminderTarget | null;
  onClose: () => void;
}

/** "Nhắc khéo" (thiết kế 22): chọn lời nhắn rồi gửi qua app chat người dùng chọn trong bảng chia sẻ. */
export function ReminderSheet({ target, onClose }: Props) {
  const [picked, setPicked] = useState(0);
  const [bank, setBank] = useState<BankAccountInput | null>(null);
  const [withBank, setWithBank] = useState(true);
  const [link, setLink] = useState<DebtLink | null>(null);
  const [withLink, setWithLink] = useState(true);
  /** Lần đầu thì chiếu hướng dẫn xong mới mở bảng, vì hai Modal chồng nhau sẽ che mất video. */
  const guided = useGuideSeen('remind');
  const load = useAsyncAction();
  const send = useAsyncAction();
  const turnOff = useAsyncAction();
  const texts = useMemo(() => (target ? reminderTexts(target.amount, target.about) : []), [target]);

  useEffect(() => {
    if (!target) return;
    const { groupId, userId } = target;
    setPicked(0);
    setLink(null);
    setWithLink(true);
    void load.run(async () => {
      const [profile, current] = await Promise.all([
        container.profile.get.execute(),
        groupId ? container.settlement.findDebtLink.execute(groupId, userId) : null,
      ]);
      setBank(profile.bankAccount);
      setLink(current);
    });
  }, [target, load.run]);

  const share = async () => {
    if (!target) return;
    const { groupId, userId } = target;
    const sent = await send.run(async () => {
      const sending =
        groupId && withLink
          ? await container.settlement.createDebtLink.execute(groupId, userId)
          : null;
      const message = composeReminder(texts[picked]!, withBank ? bank : null, sending?.url ?? null);
      return Share.share({ message });
    });
    if (sent) onClose();
  };
  const turnOffLink = async () => {
    if (!target?.groupId) return;
    const { groupId, userId } = target;
    const done = await turnOff.run(() =>
      container.settlement.removeDebtLink.execute(groupId, userId),
    );
    if (!done) return;
    setLink(null);
    setWithLink(false);
  };

  return (
    <>
      {target ? <FirstGuide id="remind" /> : null}
      <Sheet visible={!!target && guided} onClose={onClose}>
        {target ? (
          <>
            <View style={styles.row}>
              <Avatar id={target.userId} name={target.name} />
              <View style={styles.flex}>
                <AppText variant="h2" numberOfLines={2}>
                  Nhắc khéo {target.name}
                </AppText>
                <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                  {target.about}, {formatCurrency(target.amount)}
                </AppText>
              </View>
              <Tam mood="remind" size={64} />
            </View>
            <AppText variant="captionStrong" color={colors.textSecondary}>
              Chọn lời nhắn
            </AppText>
            <View style={styles.list} accessibilityRole="radiogroup">
              {texts.map((text, i) => {
                const on = i === picked;
                return (
                  <Pressable
                    key={text}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    onPress={() => setPicked(i)}
                    style={[styles.option, on && styles.optionOn]}
                  >
                    <AppText variant="body" style={styles.flex}>
                      {text}
                    </AppText>
                    <View style={[styles.radio, on && styles.radioOn]}>
                      {on ? <Feather name="check" size={16} color={colors.onBrand} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
            {target.groupId ? (
              <View>
                <View style={styles.row}>
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong">Gửi kèm link xem nợ</AppText>
                    <AppText variant="caption" color={colors.textSecondary}>
                      Mở bằng trình duyệt, có số tiền và mã QR. Ai có link cũng thấy số tài khoản
                      của bạn.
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
            ) : null}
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
              title="Gửi lời nhắc"
              loading={send.loading}
              disabled={load.loading || turnOff.loading}
              onPress={() => void share()}
            />
          </>
        ) : null}
      </Sheet>
    </>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    list: { gap: space.sm },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      padding: space.lg,
      borderRadius: radius.md,
      borderWidth: 2,
      borderColor: colors.subtle,
      backgroundColor: colors.subtle,
    },
    optionOn: { borderColor: colors.brand, backgroundColor: colors.accentSoft },
    radio: {
      width: 24,
      height: 24,
      borderRadius: radius.full,
      borderWidth: 2,
      borderColor: colors.disabled,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioOn: { borderColor: colors.brand, backgroundColor: colors.brand },
  }),
);
