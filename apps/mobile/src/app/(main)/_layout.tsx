import { Tabs } from 'expo-router';
import { BottomNav } from '@/shared/components/BottomNav';

const icons = { index: 'home', friends: 'users', profile: 'user' } as const;

export default function MainLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <BottomNav {...props} icons={icons} />}
    >
      <Tabs.Screen name="index" options={{ title: 'Trang chủ' }} />
      <Tabs.Screen name="friends" options={{ title: 'Bạn bè' }} />
      <Tabs.Screen name="profile" options={{ title: 'Tôi' }} />
    </Tabs>
  );
}
