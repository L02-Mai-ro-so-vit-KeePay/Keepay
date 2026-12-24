import { Stack } from 'expo-router';
import { pushTransition } from '@/shared/motion/screenTransition';

export default function FriendsLayout() {
  return <Stack screenOptions={{ headerShown: false, ...pushTransition() }} />;
}
