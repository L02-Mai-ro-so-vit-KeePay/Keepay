import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { container } from '@/core/di/container';
import { setUnread, unreadCount } from '@/features/notification/domain/unread';
import { obtainPushToken, pushPermission, rememberPushToken } from './push';
import { usePushUseful } from './pushPrompt';
import { routeForPush } from './pushRoute';

/**
 * Chạy khi đã đăng nhập: đăng ký token nếu đã có quyền, nếu chưa hỏi thì để màn hình
 * giải thích lý do trước (askVisible) rồi mới hiện hộp thoại xin quyền của hệ thống.
 * Chạm thông báo (kể cả lúc app đang tắt) thì mở đúng nhóm / khoản chi.
 */
export function usePushSetup() {
  const router = useRouter();
  const [askVisible, setAskVisible] = useState(false);
  const useful = usePushUseful();
  const handled = useRef<string | null>(null);

  const register = useCallback(async (ask: boolean) => {
    const token = await obtainPushToken(ask);
    if (!token) return;
    try {
      await container.profile.pushTokens.registerPushToken(token);
      rememberPushToken(token);
    } catch (e) {
      console.warn('[push] Không đăng ký được token', e instanceof Error ? e.name : e);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      const p = await pushPermission();
      if (p === 'granted') await register(false);
      else if (p === 'undetermined') setAskVisible(true);
    })();
  }, [register]);

  useEffect(() => {
    const open = (r: Notifications.NotificationResponse | null) => {
      if (!r || handled.current === r.notification.request.identifier) return;
      handled.current = r.notification.request.identifier;
      const route = routeForPush(r.notification.request.content.data);
      if (route) router.push(route);
    };
    void Notifications.getLastNotificationResponseAsync().then(open);
    const opened = Notifications.addNotificationResponseReceivedListener(open);
    const received = Notifications.addNotificationReceivedListener(() =>
      setUnread(unreadCount() + 1),
    );
    return () => {
      opened.remove();
      received.remove();
    };
  }, [router]);

  return {
    askVisible: askVisible && useful,
    accept: () => {
      setAskVisible(false);
      void register(true);
    },
    dismiss: () => setAskVisible(false),
  };
}
