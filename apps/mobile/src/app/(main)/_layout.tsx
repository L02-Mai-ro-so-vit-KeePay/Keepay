import { Tabs, useRouter } from 'expo-router';
import { useState } from 'react';
import { usePushSetup } from '@/core/push/usePushSetup';
import { GroupPickerSheet } from '@/features/expense/presentation/components/GroupPickerSheet';
import { AppText } from '@/shared/components/AppText';
import { BottomNav } from '@/shared/components/BottomNav';
import { Button } from '@/shared/components/Button';
import { Sheet } from '@/shared/components/Sheet';
import { colors } from '@/shared/theme';

const icons = { index: 'home', friends: 'users', profile: 'user' } as const;

export default function MainLayout() {
  const router = useRouter();
  const [picking, setPicking] = useState(false);
  const push = usePushSetup();
  return (
    <>
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={(props) => <BottomNav {...props} icons={icons} onPlus={() => setPicking(true)} />}
      >
        <Tabs.Screen name="index" options={{ title: 'Trang chủ' }} />
        <Tabs.Screen name="friends" options={{ title: 'Bạn bè' }} />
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
      <Sheet visible={push.askVisible} onClose={push.dismiss} title="Bật thông báo?">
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
