import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText } from '@/shared/components/Screen';
import { SectionHeader } from '@/shared/components/SectionHeader';
import { showToast } from '@/shared/components/Toast';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { space } from '@/shared/theme';
import type { FriendRequests, Person } from '../../domain/entities/FriendRequest';

interface Props {
  requests: FriendRequests;
  /** Gọi sau mỗi lần đồng ý, từ chối hoặc thu hồi để tải lại danh sách. */
  onChanged: () => void;
}

/** Lời mời đang chờ ở đầu tab Bạn bè; không có lời mời nào thì không hiện gì. */
export function FriendRequestList({ requests, onChanged }: Props) {
  const act = useAsyncAction();
  /** Nút đang chờ, để vòng xoay hiện đúng nút vừa bấm. */
  const [busy, setBusy] = useState<string | null>(null);
  const state = (key: string) => ({
    loading: act.loading && busy === key,
    disabled: act.loading && busy !== key,
  });
  const apply = async (key: string, action: () => Promise<unknown>, message: string) => {
    setBusy(key);
    const ok = await act.run(() => action().then(() => true));
    if (ok) showToast(message);
    // Lỗi thường là lời mời vừa bị thu hồi, nên cũng tải lại.
    onChanged();
  };
  const accept = (p: Person) =>
    apply(
      `accept:${p.id}`,
      () => container.friend.acceptRequest.execute(p.id),
      `Đã kết bạn với ${p.displayName}`,
    );
  const remove = (p: Person, message: string) =>
    apply(`remove:${p.id}`, () => container.friend.removeRequest.execute(p.id), message);

  if (requests.incoming.length + requests.outgoing.length === 0 && !act.error) return null;
  return (
    <>
      <ErrorText message={act.error} />
      {requests.incoming.length > 0 ? <SectionHeader title="Lời mời kết bạn" /> : null}
      {requests.incoming.map((p) => (
        <Card key={p.id} tone="accent">
          <ListRow
            leading={<Avatar id={p.id} name={p.displayName} size={48} />}
            title={p.displayName}
            subtitle="Muốn kết bạn với bạn"
          />
          <View style={styles.actions}>
            <View style={styles.flex}>
              <Button
                compact
                title="Đồng ý"
                {...state(`accept:${p.id}`)}
                onPress={() => void accept(p)}
              />
            </View>
            <View style={styles.flex}>
              <Button
                compact
                variant="secondary"
                title="Từ chối"
                {...state(`remove:${p.id}`)}
                onPress={() => void remove(p, 'Đã từ chối lời mời')}
              />
            </View>
          </View>
        </Card>
      ))}
      {requests.outgoing.length > 0 ? <SectionHeader title="Đã gửi, chờ đồng ý" /> : null}
      {requests.outgoing.map((p) => (
        <Card key={p.id} style={styles.item}>
          <ListRow
            leading={<Avatar id={p.id} name={p.displayName} size={48} />}
            title={p.displayName}
            trailing={
              <Button
                compact
                variant="ghost"
                title="Thu hồi"
                {...state(`remove:${p.id}`)}
                onPress={() => void remove(p, 'Đã thu hồi lời mời')}
              />
            }
          />
        </Card>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: space.sm },
  flex: { flex: 1 },
  item: { paddingVertical: space.xs },
});
