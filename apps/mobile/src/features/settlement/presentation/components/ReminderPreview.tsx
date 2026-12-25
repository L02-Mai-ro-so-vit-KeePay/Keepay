import { reminderNotice } from '@keepay/shared';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useAppSelector } from '@/core/store/hooks';
import { AppText } from '@/shared/components/AppText';
import { SegmentedControl } from '@/shared/components/SegmentedControl';
import { colors, radius, space, themed } from '@/shared/theme';
import icon from '../../../../../assets/icon.png';
import { RemindedDebtCard } from './RemindedDebtCard';

interface Props {
  name: string;
  amount: number;
  groupName: string;
  expense?: string;
}

type Place = 'outside' | 'inside';
const places: { value: Place; label: string }[] = [
  { value: 'outside', label: 'Ngoài app' },
  { value: 'inside', label: 'Trong app' },
];

/** Cho người nhắc thấy đúng những gì bên kia sẽ thấy, để yên tâm bấm. */
export function ReminderPreview({ name, amount, groupName, expense }: Props) {
  const [place, setPlace] = useState<Place>('outside');
  const me = useAppSelector((s) => s.auth.user);
  const notice = reminderNotice({ amount, groupName, expense });
  return (
    <View style={styles.wrap}>
      <AppText variant="captionStrong" color={colors.textSecondary}>
        {name} sẽ thấy
      </AppText>
      <SegmentedControl options={places} value={place} onChange={setPlace} />
      <View style={styles.stage} pointerEvents="none">
        {place === 'outside' ? (
          <View style={styles.notice}>
            <Image source={icon} style={styles.icon} accessibilityIgnoresInvertColors />
            <View style={styles.flex}>
              <AppText variant="caption" color={colors.textSecondary}>
                KeePay, bây giờ
              </AppText>
              <AppText variant="bodyStrong">{notice.title}</AppText>
              <AppText variant="body">{notice.body}</AppText>
            </View>
          </View>
        ) : (
          <RemindedDebtCard
            amount={amount}
            groupName={groupName}
            toUserId={me?.id ?? 'me'}
            toName={me?.displayName ?? ''}
            onPay={() => undefined}
          />
        )}
      </View>
      <AppText variant="caption" color={colors.textSecondary}>
        {place === 'outside'
          ? `Thông báo bật lên trên điện thoại, chạm vào là mở đúng khoản này. Nếu ${name} tắt thông báo thì mở app sẽ thấy.`
          : 'Thẻ viền cam nằm đầu Trang chủ, và có trong mục Thông báo.'}
      </AppText>
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    flex: { flex: 1, gap: 2 },
    wrap: { gap: space.md },
    // Cao bằng nhau ở hai chế độ để bảng không nhảy khi chuyển.
    stage: {
      minHeight: 168,
      justifyContent: 'center',
      padding: space.md,
      borderRadius: radius.lg,
      backgroundColor: colors.subtle,
    },
    notice: {
      flexDirection: 'row',
      gap: space.md,
      padding: space.lg,
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
    },
    icon: { width: 36, height: 36, borderRadius: radius.sm },
  }),
);
