import type { BankAccountInput } from '@keepay/shared';
import { Feather } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Share, StyleSheet, Switch, View } from 'react-native';
import { container } from '@/core/di/container';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { ErrorText } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { Tam } from '@/shared/components/Tam';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, radius, space } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { composeReminder, reminderTexts } from '../../domain/reminder';

export interface ReminderTarget {
  userId: string;
  name: string;
  amount: number;
  /** Tên khoản chi hoặc tên nhóm, điền vào lời nhắn. */
  about: string;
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
  const load = useAsyncAction();
  const send = useAsyncAction();
  const texts = useMemo(() => (target ? reminderTexts(target.amount, target.about) : []), [target]);

  useEffect(() => {
    if (!target) return;
    setPicked(0);
    void load.run(async () => setBank((await container.profile.get.execute()).bankAccount));
  }, [target, load.run]);

  const share = async () => {
    const message = composeReminder(texts[picked]!, withBank ? bank : null);
    if (await send.run(() => Share.share({ message }))) onClose();
  };

  return (
    <Sheet visible={!!target} onClose={onClose}>
      {target ? (
        <>
          <View style={styles.row}>
            <Avatar id={target.userId} name={target.name} />
            <View style={styles.flex}>
              <AppText variant="h2" numberOfLines={2}>
                Nhắc khéo {target.name}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                {target.about} · {formatCurrency(target.amount)}
              </AppText>
            </View>
            <Tam mood="remind" size={88} />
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
          {bank ? (
            <View style={styles.row}>
              <View style={styles.flex}>
                <AppText variant="bodyStrong">Gửi kèm số tài khoản</AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  {bank.accountNumber} · {bank.accountHolder}
                </AppText>
              </View>
              <Switch
                accessibilityLabel="Gửi kèm số tài khoản"
                value={withBank}
                onValueChange={setWithBank}
                trackColor={{ true: colors.brand, false: colors.disabled }}
                thumbColor={colors.surface}
              />
            </View>
          ) : null}
          <ErrorText message={load.error ?? send.error} />
          <Button
            icon="send"
            title="Gửi lời nhắc"
            loading={send.loading}
            onPress={() => void share()}
          />
        </>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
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
});
