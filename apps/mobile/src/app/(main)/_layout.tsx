import { Tabs, useIsFocused } from 'expo-router';
import { useState } from 'react';
import { usePushSetup } from '@/core/push/usePushSetup';
import { GroupPickerSheet } from '@/features/expense/presentation/components/GroupPickerSheet';
import { badgeText } from '@/features/notification/domain/usecases/notification.usecases';
import { useUnread } from '@/features/notification/domain/unread';
import { AppText } from '@/shared/components/AppText';
import { BottomNav } from '@/shared/components/BottomNav';
import { Button } from '@/shared/components/Button';
import { Sheet } from '@/shared/components/Sheet';
import { colors } from '@/shared/theme';
import { useAppRouter } from '@/shared/hooks/useAppRouter';

const icons = {
  index: 'home',
  friends: 'users',
  notifications: 'bell',
  profile: 'user',
} as const;

export default function MainLayout() {
  const router = useAppRouter();
  const [picking, setPicking] = useState(false);
  const push = usePushSetup();
  const unread = useUnread();
  // Các màn mở bên trên vẫn đang dùng thì chờ quay về tab mới hỏi.
  const focused = useIsFocused();
  return (
    <>
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={(props) => (
          <BottomNav
            {...props}
            icons={icons}
            badges={unread > 0 ? { notifications: badgeText(unread) } : undefined}
            onPlus={() => setPicking(true)}
          />
        )}
      >
        <Tabs.Screen name="index" options={{ title: 'Trang chủ' }} />
        <Tabs.Screen name="friends" options={{ title: 'Bạn bè' }} />
        <Tabs.Screen name="notifications" options={{ title: 'Thông báo' }} />
        <Tabs.Screen name="profile" options={{ title: 'Tôi' }} />
      </Tabs>
      <GroupPickerSheet
        visible={picking}
        onClose={() => setPicking(false)}
        onPick={(groupId) => {
          setPicking(false);
          router.push(`/group/${groupId}/create-expense`);
        }}
        onCreateGroup={() => {
          setPicking(false);
          router.push('/group/create');
        }}
      />
      <Sheet visible={push.askVisible && focused} onClose={push.dismiss} title="Bật thông báo?">
        <AppText variant="body" color={colors.textSecondary}>
          KeePay báo cho bạn khi có khoản chi mới cần trả, và khi ai đó báo đã chuyển tiền để bạn
          xác nhận. Không gửi quảng cáo.
        </AppText>
        <Button title="Bật thông báo" icon="bell" onPress={push.accept} />
        <Button variant="ghost" title="Để sau" onPress={push.dismiss} />
      </Sheet>
    </>
  );
}
