import { bankNameOf } from '@keepay/shared';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { container } from '@/core/di/container';
import { useAppDispatch, useAppSelector } from '@/core/store/hooks';
import { logout } from '@/features/auth/store/authSlice';
import { BankLogo } from '@/shared/bank/BankLogo';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { IconTile } from '@/shared/components/IconTile';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, radius, space } from '@/shared/theme';
import type { Profile } from '../../domain/entities/Profile';

const chevron = <Feather name="chevron-right" size={20} color={colors.textSecondary} />;

/** Tab Tôi (thiết kế 09). */
export function ProfileScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const user = useAppSelector((s) => s.auth.user);
  const [profile, setProfile] = useState<Profile | null>(null);
  const load = useAsyncAction();
  const settings = useAsyncAction();
  const runLoad = load.run;

  // Tải lại mỗi lần quay về, để thấy ngay tài khoản ngân hàng vừa sửa.
  const reload = useCallback(
    () => runLoad(async () => setProfile(await container.profile.get.execute())),
    [runLoad],
  );
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const toggleNotifications = async (enabled: boolean) => {
    const updated = await settings.run(() =>
      container.profile.updateSettings.execute({ notificationsEnabled: enabled }),
    );
    if (updated) setProfile(updated);
  };

  const name = profile?.displayName ?? user?.displayName ?? '';
  const bank = profile?.bankAccount;
  const bankLine = bank
    ? `${bankNameOf(bank.bankBin)} ••• ${bank.accountNumber.slice(-3)}`
    : profile
      ? 'Chưa thêm tài khoản ngân hàng'
      : load.error
        ? 'Chưa tải được'
        : 'Đang tải…';

  return (
    <Screen tabBarSpace bleed brandTop>
      <View style={styles.hero}>
        <View style={styles.blob} />
        <Avatar id={user?.id ?? 'me'} name={name || '?'} size={84} />
        <AppText variant="h2" color={colors.onBrand}>
          {name}
        </AppText>
        <AppText variant="body" color={colors.positiveSoft}>
          {profile?.phone ?? ' '}
        </AppText>
      </View>

      <View style={styles.body}>
        <ErrorText
          message={load.error ?? settings.error}
          onRetry={load.error ? () => void reload() : undefined}
        />
        <Card
          style={styles.item}
          onPress={() => router.push('/account')}
          accessibilityLabel="Tài khoản"
        >
          <ListRow
            leading={
              <IconTile tone="positive">
                <Feather name="user" size={20} color={colors.ink} />
              </IconTile>
            }
            title="Tài khoản"
            subtitle="Ảnh, tên, email, mật khẩu"
            trailing={chevron}
          />
        </Card>
        <Card
          style={styles.item}
          onPress={() => router.push('/bank-account')}
          accessibilityLabel="Nhận tiền vào"
        >
          <ListRow
            leading={
              bank ? (
                <BankLogo bin={bank.bankBin} size={44} />
              ) : (
                <IconTile tone="positive">
                  <MaterialCommunityIcons name="bank-outline" size={22} color={colors.ink} />
                </IconTile>
              )
            }
            title="Nhận tiền vào"
            subtitle={bankLine}
            trailing={chevron}
          />
        </Card>
        <Card
          style={styles.item}
          onPress={() => router.push('/friends/my-qr')}
          accessibilityLabel="Mã QR của tôi"
        >
          <ListRow
            leading={
              <IconTile tone="accent">
                <MaterialCommunityIcons name="qrcode" size={22} color={colors.ink} />
              </IconTile>
            }
            title="Mã QR của tôi"
            subtitle="Bạn bè quét để kết bạn"
            trailing={chevron}
          />
        </Card>
        <Card style={styles.item}>
          <ListRow
            leading={
              <IconTile tone="negative">
                <Feather name="bell" size={20} color={colors.ink} />
              </IconTile>
            }
            title="Thông báo"
            trailing={
              <Switch
                accessibilityLabel="Bật thông báo"
                value={profile?.notificationsEnabled ?? true}
                disabled={!profile || settings.loading}
                onValueChange={(v) => void toggleNotifications(v)}
                trackColor={{ true: colors.brand, false: colors.disabled }}
                thumbColor={colors.surface}
              />
            }
          />
        </Card>
        <Button title="Đăng xuất" variant="danger" onPress={() => void dispatch(logout())} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: space.xs,
    paddingTop: space.xl,
    paddingBottom: space.xxl,
    backgroundColor: colors.brand,
    borderBottomLeftRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
    overflow: 'hidden',
  },
  blob: {
    position: 'absolute',
    top: -110,
    left: -70,
    width: 200,
    height: 200,
    borderRadius: radius.full,
    backgroundColor: colors.brandSoft,
  },
  item: { paddingVertical: space.xs },
  body: { paddingHorizontal: space.screen, gap: space.sm },
});
