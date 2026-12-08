import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { EmptyState } from '@/shared/components/EmptyState';
import { IconButton } from '@/shared/components/IconButton';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { SectionHeader } from '@/shared/components/SectionHeader';
import { Sheet } from '@/shared/components/Sheet';
import { SkeletonList } from '@/shared/components/Skeleton';
import { TextField } from '@/shared/components/TextField';
import { showToast } from '@/shared/components/Toast';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, space } from '@/shared/theme';
import type { Friend } from '../../domain/entities/Friend';

export function FriendsScreen() {
  const router = useRouter();
  const [friends, setFriends] = useState<Friend[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [phone, setPhone] = useState('');
  const load = useAsyncAction();
  const add = useAsyncAction();
  const runLoad = load.run;

  const reload = useCallback(
    () => runLoad(async () => setFriends(await container.friend.list.execute())),
    [runLoad],
  );
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const submit = async () => {
    const friend = await add.run(() => container.friend.addByPhone.execute(phone));
    if (friend) {
      setAdding(false);
      setPhone('');
      showToast(`Đã kết bạn với ${friend.displayName}`);
      void reload();
    }
  };

  return (
    <Screen tabBarSpace refreshing={load.loading && !!friends} onRefresh={reload}>
      <View style={styles.header}>
        <AppText variant="h1">Bạn bè</AppText>
        <IconButton
          accessibilityLabel="Quét mã QR kết bạn"
          onPress={() => router.push('/friends/scan')}
        >
          <Feather name="maximize" size={20} color={colors.ink} />
        </IconButton>
      </View>

      <Card tone="positive">
        <View style={styles.invite}>
          <AppText variant="title">Mời bạn bè dùng KeePay</AppText>
          <AppText variant="body" color={colors.textSecondary}>
            Bạn bè quét mã QR hoặc mở link mời là thành bạn ngay, rồi thêm được vào nhóm.
          </AppText>
          <View style={styles.inviteActions}>
            <View style={styles.flex}>
              <Button
                compact
                title="Mã QR của tôi"
                icon="grid"
                onPress={() => router.push('/friends/my-qr')}
              />
            </View>
            <View style={styles.flex}>
              <Button
                compact
                variant="secondary"
                title="Thêm bằng SĐT"
                icon="phone"
                onPress={() => setAdding(true)}
              />
            </View>
          </View>
        </View>
      </Card>

      <ErrorText message={load.error} />
      {!friends && load.loading ? <SkeletonList /> : null}
      {friends && friends.length === 0 ? (
        <EmptyState
          icon="user-plus"
          title="Chưa có bạn bè"
          message="Gửi mã QR cho bạn bè hoặc thêm bằng số điện thoại."
        />
      ) : null}
      {friends && friends.length > 0 ? (
        <>
          <SectionHeader title={`${friends.length} người bạn`} />
          <Card>
            {friends.map((f) => (
              <ListRow
                key={f.id}
                leading={<Avatar id={f.id} name={f.displayName} />}
                title={f.displayName}
                subtitle={f.phone}
              />
            ))}
          </Card>
        </>
      ) : null}

      <Sheet visible={adding} onClose={() => setAdding(false)} title="Thêm bạn bằng số điện thoại">
        <TextField
          label="Số điện thoại của bạn ấy"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="0901 234 567"
          autoFocus
        />
        <ErrorText message={add.error} />
        <Button title="Kết bạn" loading={add.loading} onPress={() => void submit()} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  invite: { gap: space.sm },
  inviteActions: { flexDirection: 'row', gap: space.sm, marginTop: space.sm },
  flex: { flex: 1 },
});
