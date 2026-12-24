import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { container } from '@/core/di/container';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { Skeleton } from '@/shared/components/Skeleton';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors } from '@/shared/theme';
import type { FoundPerson } from '../../domain/entities/FriendRequest';
import { CandidateCard } from '../components/CandidateCard';

/** Mở từ link keepay://invite/<mã> hoặc sau khi quét QR: xem là ai rồi mới gửi lời mời. */
export function InviteScreen({ code }: { code: string }) {
  const router = useRouter();
  const [found, setFound] = useState<FoundPerson | null>(null);
  const { error, run } = useAsyncAction();

  const load = useCallback(
    () => run(async () => setFound(await container.friend.findByInvite.execute(code))),
    [code, run],
  );
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Screen
      header={<TopBar title="Kết bạn" onBack={() => router.replace('/')} />}
      footer={
        <Button
          variant="secondary"
          title="Xem danh sách bạn bè"
          onPress={() => router.replace('/friends')}
        />
      }
    >
      <ErrorText message={error} onRetry={() => void load()} />
      {found ? (
        <>
          <CandidateCard found={found} />
          <AppText variant="body" color={colors.textSecondary} align="center">
            Khi người ấy đồng ý, hai bạn thêm được nhau vào nhóm để chia tiền.
          </AppText>
        </>
      ) : error ? null : (
        <Skeleton height={200} />
      )}
    </Screen>
  );
}
