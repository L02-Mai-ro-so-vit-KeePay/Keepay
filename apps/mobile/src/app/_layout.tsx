import {
  BeVietnamPro_400Regular,
  BeVietnamPro_600SemiBold,
  BeVietnamPro_700Bold,
  BeVietnamPro_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/be-vietnam-pro';
import { Stack, usePathname, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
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

/** Chặn truy cập: chưa đăng nhập -> /welcome (vừa đăng xuất -> /login); đã đăng nhập mà đang ở (auth) -> trang chủ. */
function AuthGate() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const segments = useSegments();
  const pathname = usePathname();
  const { user, status } = useAppSelector((s) => s.auth);
  /** Link mời mở khi chưa đăng nhập: giữ lại để mở tiếp sau khi đăng nhập xong. */
  const pendingInvite = useRef<string | null>(null);
  const wasSignedIn = useRef(false);

  useEffect(() => {
    void dispatch(restoreSession());
  }, [dispatch]);

  useEffect(() => {
    if (status === 'idle' || status === 'restoring') return;
    if (user) wasSignedIn.current = true;
    const inAuthGroup = segments[0] === '(auth)';
    if (!user && pathname.startsWith('/invite/')) pendingInvite.current = pathname;
    if (!user && !inAuthGroup) router.replace(wasSignedIn.current ? '/login' : '/welcome');
    else if (user && inAuthGroup) {
      router.replace(pendingInvite.current ?? '/');
      pendingInvite.current = null;
    }
  }, [user, status, segments, pathname, router]);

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
