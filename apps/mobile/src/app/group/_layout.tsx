import { Stack } from 'expo-router';

/** Mỗi màn hình tự vẽ TopBar theo design system, nên tắt header mặc định. */
export default function GroupLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
