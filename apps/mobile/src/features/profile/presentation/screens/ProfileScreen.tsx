import { bankNameOf } from '@keepay/shared';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { container } from '@/core/di/container';
import { useAppDispatch, useAppSelector } from '@/core/store/hooks';
import { themeLabel } from '@/core/theme/themeChoice';
import { useThemePreference } from '@/core/theme/themePreference';
import { logout } from '@/features/auth/store/authSlice';
import { BankLogo } from '@/shared/bank/BankLogo';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { Chevron } from '@/shared/components/Chevron';
import { IconTile } from '@/shared/components/IconTile';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { Skeleton } from '@/shared/components/Skeleton';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, radius, space, themed } from '@/shared/theme';
import { useAppRouter } from '@/shared/hooks/useAppRouter';
import type { Profile } from '../../domain/entities/Profile';

/** Tab Tôi (thiết kế 09). */
export function ProfileScreen() {
  const dispatch = useAppDispatch();
  const router = useAppRouter();
  const user = useAppSelector((s) => s.auth.user);
  const [leaving, setLeaving] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const load = useAsyncAction();
  const settings = useAsyncAction();
  const exit = useAsyncAction();
  const theme = useThemePreference();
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
    const before = profile;
    // Gạt ngay theo tay người dùng, server từ chối thì trả lại.
    setProfile((p) => p && { ...p, notificationsEnabled: enabled });
    const updated = await settings.run(() =>
      container.profile.updateSettings.execute({ notificationsEnabled: enabled }),
    );
    setProfile(updated ?? before);
  };

  const name = profile?.displayName ?? user?.displayName ?? '';
  const bank = profile?.bankAccount;
  const bankLine = bank
    ? `${bankNameOf(bank.bankBin)} đuôi ${bank.accountNumber.slice(-3)}`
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
        {profile || load.error ? (
          <AppText variant="body" color={colors.onBrandSoft}>
            {profile?.phone ?? ' '}
          </AppText>
        ) : (
          <Skeleton height={20} width={120} onBrand />
        )}
      </View>

      <View style={styles.body}>
        <ErrorText
          message={load.error ?? settings.error}
          onRetry={load.error ? () => reload() : undefined}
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
            subtitle={
              profile && !profile.email ? 'Chưa xác nhận email' : 'Ảnh, tên, email, mật khẩu'
            }
            trailing={<Chevron />}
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
            trailing={<Chevron />}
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
            trailing={<Chevron />}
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
                thumbColor={colors.paper}
              />
            }
          />
        </Card>
        <Card
          style={styles.item}
          onPress={() => router.push('/appearance')}
          accessibilityLabel="Giao diện"
        >
          <ListRow
            leading={
              <IconTile tone="accent">
                <Feather name="moon" size={20} color={colors.ink} />
              </IconTile>
            }
            title="Giao diện"
            subtitle={themeLabel(theme)}
            trailing={<Chevron />}
          />
        </Card>
        <Card
          style={styles.item}
          onPress={() => router.push('/guide')}
          accessibilityLabel="Hướng dẫn"
        >
          <ListRow
            leading={
              <IconTile tone="positive">
                <Feather name="play-circle" size={20} color={colors.ink} />
              </IconTile>
            }
            title="Hướng dẫn"
            subtitle="Video ngắn chỉ cách dùng"
            trailing={<Chevron />}
          />
        </Card>
        <Card style={styles.item}>
          <ListRow
            leading={
              <IconTile tone="subtle">
                <Feather name="file-text" size={20} color={colors.ink} />
              </IconTile>
            }
            title="Điều khoản sử dụng"
            trailing={<Chevron />}
            onPress={() => router.push('/legal/terms')}
          />
          <ListRow
            leading={
              <IconTile tone="subtle">
                <Feather name="shield" size={20} color={colors.ink} />
              </IconTile>
            }
            title="Quyền riêng tư"
            trailing={<Chevron />}
            onPress={() => router.push('/legal/privacy')}
          />
        </Card>
        <Button title="Đăng xuất" variant="danger" onPress={() => setLeaving(true)} />
      </View>
      <Sheet visible={leaving} onClose={() => setLeaving(false)} title="Đăng xuất khỏi KeePay?">
        <AppText variant="body" color={colors.textSecondary}>
          Máy này sẽ thôi nhận thông báo. Nhóm và công nợ vẫn được giữ trong tài khoản.
        </AppText>
        <ErrorText message={exit.error} />
        <Button title="Ở lại" disabled={exit.loading} onPress={() => setLeaving(false)} />
        <Button
          variant="danger"
          icon="log-out"
          title="Đăng xuất"
          loading={exit.loading}
          onPress={() => void exit.run(() => dispatch(logout()).unwrap())}
        />
      </Sheet>
    </Screen>
  );
}

const styles = themed(() =>
  StyleSheet.create({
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
  }),
);
