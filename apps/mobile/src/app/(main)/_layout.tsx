import { Tabs, useRouter } from 'expo-router';
import { useState } from 'react';
import { GroupPickerSheet } from '@/features/expense/presentation/components/GroupPickerSheet';
import { BottomNav } from '@/shared/components/BottomNav';

const icons = { index: 'home', friends: 'users', profile: 'user' } as const;

export default function MainLayout() {
  const router = useRouter();
  const [picking, setPicking] = useState(false);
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
    </>
  );
}
