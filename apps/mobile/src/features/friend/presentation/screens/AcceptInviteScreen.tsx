import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { container } from '@/core/di/container';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { Skeleton } from '@/shared/components/Skeleton';
import { showToast } from '@/shared/components/Toast';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';

/** Mở từ link keepay://invite/<mã>: kết bạn rồi chuyển sang tab Bạn bè. */
export function AcceptInviteScreen({ code }: { code: string }) {
  const router = useRouter();
  const { error, run } = useAsyncAction();
  const started = useRef(false);

  const accept = useCallback(
    () =>
      run(async () => {
        const friend = await container.friend.acceptInvite.execute(code);
        showToast(`Đã kết bạn với ${friend.displayName}`);
        router.replace('/friends');
      }),
    [code, router, run],
  );
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void accept();
  }, [accept]);

  return (
    <Screen header={<TopBar title="Lời mời kết bạn" onBack={() => router.replace('/')} />}>
      {error ? (
        <>
          <ErrorText message={error} onRetry={() => void accept()} />
          <Button title="Về trang chủ" onPress={() => router.replace('/')} />
        </>
      ) : (
        <>
          <AppText variant="body">Đang kết bạn…</AppText>
          <Skeleton />
        </>
      )}
    </Screen>
  );
}
