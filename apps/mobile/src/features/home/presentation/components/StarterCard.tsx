import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { container } from '@/core/di/container';
import { AppText } from '@/shared/components/AppText';
import { Card } from '@/shared/components/Card';
import { Chevron } from '@/shared/components/Chevron';
import { ListRow } from '@/shared/components/ListRow';
import { Tam } from '@/shared/components/Tam';
import { colors } from '@/shared/theme';
import { useAppRouter } from '@/shared/hooks/useAppRouter';

/** Người mới chưa có nhóm nào: ba việc cần làm, bấm vào là tới đúng màn. */
export function StarterCard() {
  const router = useAppRouter();
  const [done, setDone] = useState({ friend: false, bank: false });
  useFocusEffect(
    useCallback(() => {
      // Chỉ để đánh dấu việc đã làm; tải lỗi thì cứ để chưa đánh dấu.
      void Promise.all([container.friend.list.execute(), container.profile.get.execute()])
        .then(([friends, profile]) =>
          setDone({ friend: friends.length > 0, bank: !!profile.bankAccount }),
        )
        .catch(() => undefined);
    }, []),
  );
  const steps = [
    {
      title: 'Mời bạn bè',
      subtitle: 'Gửi mã QR hoặc link kết bạn',
      done: done.friend,
      open: () => router.push('/friends/my-qr'),
    },
    {
      title: 'Tạo nhóm',
      subtitle: 'Chuyến đi, phòng trọ, bữa ăn…',
      done: false,
      open: () => router.push('/group/create'),
    },
    {
      title: 'Thêm tài khoản nhận tiền',
      subtitle: 'Để bạn bè quét QR trả lại bạn',
      done: done.bank,
      open: () => router.push('/bank-account'),
    },
  ];
  return (
    <Card>
      <Tam mood="hello" size={110} />
      <AppText variant="h3">Bắt đầu trong 3 bước</AppText>
      {steps.map((s, i) => (
        <ListRow
          key={s.title}
          leading={
            s.done ? (
              <Feather
                accessibilityLabel="Đã xong"
                name="check-circle"
                size={24}
                color={colors.positive}
              />
            ) : (
              <AppText variant="h3" color={colors.brandText}>
                {i + 1}
              </AppText>
            )
          }
          title={s.title}
          subtitle={s.subtitle}
          trailing={<Chevron />}
          onPress={s.open}
        />
      ))}
    </Card>
  );
}
