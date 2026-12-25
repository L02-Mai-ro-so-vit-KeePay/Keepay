import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { ErrorText } from '@/shared/components/Screen';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { hapticSuccess } from '@/shared/motion/haptics';
import { colors, space } from '@/shared/theme';
import type { FoundPerson, FriendRelation } from '../../domain/entities/FriendRequest';

const status: Record<FriendRelation, string> = {
  self: 'Đây là tài khoản của bạn',
  none: 'Chưa là bạn bè',
  friend: 'Hai bạn đã là bạn bè',
  outgoing: 'Đã gửi lời mời, chờ đồng ý',
  incoming: 'Đã gửi lời mời cho bạn',
};

/** Người vừa tìm bằng số điện thoại, email hoặc mã QR, kèm nút hợp với quan hệ hiện tại. */
export function CandidateCard({ found }: { found: FoundPerson }) {
  const { candidate } = found;
  const [relation, setRelation] = useState(candidate.relation);
  const act = useAsyncAction();

  const change = async (action: () => Promise<FriendRelation>) => {
    const next = await act.run(action);
    if (!next) return;
    if (next !== 'none') hapticSuccess();
    setRelation(next);
  };
  const send = () =>
    change(async () => (await container.friend.sendRequest.execute(found.target)).relation);
  const accept = () =>
    change(async () => {
      await container.friend.acceptRequest.execute(candidate.id);
      return 'friend';
    });
  const withdraw = () =>
    change(async () => {
      await container.friend.removeRequest.execute(candidate.id);
      return 'none';
    });

  return (
    <Card>
      <View style={styles.person}>
        <Avatar id={candidate.id} name={candidate.displayName} size={80} />
        <AppText variant="title" align="center">
          {candidate.displayName}
        </AppText>
        <AppText variant="caption" color={colors.textSecondary}>
          {status[relation]}
        </AppText>
      </View>
      <ErrorText message={act.error} />
      {relation === 'none' ? (
        <Button
          icon="user-plus"
          title="Gửi lời mời kết bạn"
          loading={act.loading}
          onPress={() => void send()}
        />
      ) : null}
      {relation === 'incoming' ? (
        <Button
          icon="check"
          title="Đồng ý kết bạn"
          loading={act.loading}
          onPress={() => void accept()}
        />
      ) : null}
      {relation === 'outgoing' ? (
        <Button
          variant="secondary"
          title="Thu hồi lời mời"
          loading={act.loading}
          onPress={() => void withdraw()}
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  person: { alignItems: 'center', gap: space.xs, paddingVertical: space.sm },
});
