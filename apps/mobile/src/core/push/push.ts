import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Token đã đăng ký với server trong phiên này, để gỡ khi đăng xuất. */
let registeredToken: string | null = null;

export type PushPermission = 'granted' | 'undetermined' | 'denied' | 'unsupported';

export async function pushPermission(): Promise<PushPermission> {
  if (!Device.isDevice) return 'unsupported';
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return 'granted';
  return p.canAskAgain ? 'undetermined' : 'denied';
}

/**
 * Xin quyền (nếu cần) và lấy Expo push token. Trả null khi không có quyền hoặc máy không hỗ trợ
 * (máy ảo, Expo Go trên Android, hoặc app chưa có EAS projectId).
 */
export async function obtainPushToken(ask: boolean): Promise<string | null> {
  if (!Device.isDevice) return null;
  // Android 13 chỉ hiện hộp thoại xin quyền khi app đã có ít nhất một kênh thông báo.
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Mặc định',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    // Mức HIGH mới bật lên màn hình khi đang ở ngoài app. Tên kênh khớp với server (notifications.service).
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Nhắc khoản chưa trả',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  let { granted } = await Notifications.getPermissionsAsync();
  if (!granted && ask) granted = (await Notifications.requestPermissionsAsync()).granted;
  if (!granted) return null;
  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId ?? undefined;
  try {
    return (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
  } catch (e) {
    console.warn('[push] Không lấy được push token', e instanceof Error ? e.name : e);
    return null;
  }
}

export function rememberPushToken(token: string | null) {
  registeredToken = token;
}

export function takeRegisteredPushToken(): string | null {
  const t = registeredToken;
  registeredToken = null;
  return t;
}
