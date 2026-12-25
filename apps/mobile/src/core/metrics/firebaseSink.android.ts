import Constants, { ExecutionEnvironment } from 'expo-constants';
import type { MetricsSink } from './metrics';

/** Bản dev không gửi, để số liệu chỉ gồm người dùng thật; Expo Go không có module native của Firebase. */
export async function loadFirebaseSink(): Promise<MetricsSink | null> {
  if (__DEV__ || Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null;
  const [{ getAnalytics, logEvent, logScreenView }, { getCrashlytics, recordError }] =
    await Promise.all([
      import('@react-native-firebase/analytics'),
      import('@react-native-firebase/crashlytics'),
    ]);
  const analytics = getAnalytics();
  // Lấy Crashlytics cũng là lúc nó bắt đầu nhận lỗi JavaScript làm sập app.
  const crashlytics = getCrashlytics();
  return {
    event: (name, params) => logEvent(analytics, name, params),
    screen: (name) =>
      void logScreenView(analytics, { screen_name: name, screen_class: name }).catch(() => {}),
    error: (error) => recordError(crashlytics, error),
  };
}
