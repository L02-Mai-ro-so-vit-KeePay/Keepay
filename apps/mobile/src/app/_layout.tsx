import {
  BeVietnamPro_400Regular,
  BeVietnamPro_600SemiBold,
  BeVietnamPro_700Bold,
  BeVietnamPro_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/be-vietnam-pro';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { store } from '@/core/store';
import { useAppDispatch, useAppSelector } from '@/core/store/hooks';
import { restoreSession } from '@/features/auth/store/authSlice';
import { ToastHost } from '@/shared/components/Toast';
import { colors } from '@/shared/theme';

function Loading() {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.canvas,
      }}
    >
      <ActivityIndicator color={colors.brand} />
    </View>
  );
}

/** Chặn truy cập: chưa đăng nhập -> /login; đã đăng nhập mà đang ở (auth) -> trang chủ. */
function AuthGate() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const segments = useSegments();
  const { user, status } = useAppSelector((s) => s.auth);

  useEffect(() => {
    void dispatch(restoreSession());
  }, [dispatch]);

  useEffect(() => {
    if (status === 'idle' || status === 'restoring') return;
    const inAuthGroup = segments[0] === '(auth)';
    if (!user && !inAuthGroup) router.replace('/login');
    else if (user && inAuthGroup) router.replace('/');
  }, [user, status, segments, router]);

  if (status === 'idle' || status === 'restoring') return <Loading />;
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }}
    />
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    BeVietnamPro_400Regular,
    BeVietnamPro_600SemiBold,
    BeVietnamPro_700Bold,
    BeVietnamPro_800ExtraBold,
  });
  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        {fontsLoaded ? <AuthGate /> : <Loading />}
        <ToastHost />
      </SafeAreaProvider>
    </Provider>
  );
}
