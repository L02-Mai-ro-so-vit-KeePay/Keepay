import { Stack } from 'expo-router';
import { createTransition, pushTransition } from '@/shared/motion/screenTransition';

/** Mỗi màn hình tự vẽ TopBar theo design system, nên tắt header mặc định. */
export default function GroupLayout() {
  return (
    // Tắt vuốt để quay lại ở màn ghi và sửa khoản chi, vì vuốt nhầm là mất những gì đang nhập.
    <Stack screenOptions={{ headerShown: false, ...pushTransition() }}>
      <Stack.Screen name="create" options={createTransition()} />
      <Stack.Screen
        name="[id]/create-expense"
        options={{ ...createTransition(), gestureEnabled: false }}
      />
      <Stack.Screen name="[id]/settle" options={createTransition()} />
      <Stack.Screen name="[id]/received" options={createTransition()} />
      <Stack.Screen name="[id]/edit-expense" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
