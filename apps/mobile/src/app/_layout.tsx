import {
  BeVietnamPro_400Regular,
  BeVietnamPro_600SemiBold,
  BeVietnamPro_700Bold,
  BeVietnamPro_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/be-vietnam-pro';
import { Stack, usePathname, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { useColorScheme, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { useAppMetrics } from '@/core/metrics/useAppMetrics';
import { loadGuidesSeen } from '@/core/storage/guidesSeen';
import { isIntroSeen, loadIntroSeen } from '@/core/storage/introSeen';
import { store } from '@/core/store';
import { useAppDispatch, useAppSelector } from '@/core/store/hooks';
import { isDarkTheme, loadTheme, syncTheme, useThemeSignature } from '@/core/theme/themePreference';
import { newAccountGreeted, restoreSession } from '@/features/auth/store/authSlice';
import { TamLoading } from '@/shared/components/TamLoading';
import { ToastHost } from '@/shared/components/Toast';
import { UnreachableView } from '@/shared/components/UnreachableView';
import { SLOW_MESSAGE, useSlow } from '@/shared/hooks/useSlow';
import { isReduceMotion } from '@/shared/motion/motion';
import { fadeTransition, pushTransition } from '@/shared/motion/screenTransition';
import { colors } from '@/shared/theme';

function Loading() {
  const slow = useSlow();
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.canvas,
      }}
    >
      <TamLoading label={slow ? SLOW_MESSAGE : 'Đang mở KeePay…'} />
    </View>
  );
}

/** Lần đầu mở app thì xem giới thiệu trước; ai bật "Giảm chuyển động" thì vào thẳng màn chào mừng. */
const firstScreen = () => (isIntroSeen() || isReduceMotion() ? '/welcome' : '/intro');

/** Chặn truy cập: chưa đăng nhập -> firstScreen (vừa đăng xuất -> /login); đã đăng nhập mà đang ở (auth) -> trang chủ. */
function AuthGate() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const segments = useSegments();
  const pathname = usePathname();
  const theme = useThemeSignature();
  const systemScheme = useColorScheme();
  const { user, status, error, newAccount } = useAppSelector((s) => s.auth);
  /** Link mời mở khi chưa đăng nhập: giữ lại để mở tiếp sau khi đăng nhập xong. */
  const pendingInvite = useRef<string | null>(null);
  const wasSignedIn = useRef(false);

  useEffect(() => {
    void dispatch(restoreSession());
  }, [dispatch]);

  useEffect(() => {
    if (status === 'idle' || status === 'restoring' || status === 'unreachable') return;
    if (user) wasSignedIn.current = true;
    // Lúc điều hướng chưa dựng xong mà đã chuyển thì màn đích bị mở hai lần.
    if (segments[0] === undefined) return;
    const inAuthGroup = segments[0] === '(auth)';
    if (!user && pathname.startsWith('/invite/')) pendingInvite.current = pathname;
    // Điều khoản đọc được trước khi tạo tài khoản.
    if (!user && !inAuthGroup && segments[0] !== 'legal')
      router.replace(wasSignedIn.current ? '/login' : firstScreen());
    else if (user && inAuthGroup) {
      router.replace(pendingInvite.current ?? '/');
      pendingInvite.current = null;
    } else if (user && newAccount) {
      // Đợi rời (auth) xong mới mở, nếu không lệnh replace ở trên sẽ nuốt mất màn này.
      dispatch(newAccountGreeted());
      router.push('/account/email?first=1');
    }
  }, [user, status, newAccount, segments, pathname, router, dispatch]);

  const signedOutScreen = segments[0] === '(auth)' || segments[0] === 'legal';
  useAppMetrics(
    (status === 'ready' || status === 'submitting') &&
      (user ? segments[0] !== '(auth)' : signedOutScreen),
  );

  const canRedraw = segments[0] === '(main)' || segments[0] === 'appearance';
  useEffect(() => {
    if (canRedraw) syncTheme();
  }, [canRedraw, systemScheme]);

  const [failure, setFailure] = useState<string | null>(null);
  const nextFailure = status === 'unreachable' ? error : status === 'restoring' ? failure : null;
  if (nextFailure !== failure) setFailure(nextFailure);
  if (status === 'idle' || (status === 'restoring' && !failure)) return <Loading />;
  if (failure)
    return <UnreachableView message={failure} onRetry={() => void dispatch(restoreSession())} />;
  return (
    <Stack
      // Style chỉ được đọc lúc vẽ, nên đổi giao diện phải dựng lại các màn; vị trí điều hướng vẫn giữ.
      key={theme}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.canvas },
        ...pushTransition(),
      }}
    >
      {/* Màn đứng đầu được dựng ngay lúc mở app, trước khi AuthGate chuyển hướng, nên không để intro ở đó. */}
      {['welcome', 'intro', 'login', 'register', 'google-phone', 'forgot-password'].map((name) => (
        <Stack.Screen key={name} name={`(auth)/${name}`} options={fadeTransition()} />
      ))}
      <Stack.Screen name="(main)" options={fadeTransition()} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    BeVietnamPro_400Regular,
    BeVietnamPro_600SemiBold,
    BeVietnamPro_700Bold,
    BeVietnamPro_800ExtraBold,
  });
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const theme = useThemeSignature();
  useEffect(() => {
    void Promise.all([loadTheme(), loadIntroSeen(), loadGuidesSeen()]).finally(() =>
      setSettingsLoaded(true),
    );
  }, []);
  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <StatusBar style={isDarkTheme() ? 'light' : 'dark'} />
        {fontsLoaded && settingsLoaded ? <AuthGate /> : <Loading />}
        <ToastHost key={theme} />
      </SafeAreaProvider>
    </Provider>
  );
}
