import { BANK_BINS } from '@keepay/shared';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { container } from '@/core/di/container';
import { useAppDispatch } from '@/core/store/hooks';
import { logout } from '@/features/auth/store/authSlice';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { Chip, ChipGroup } from '@/shared/components/Chip';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { SectionHeader } from '@/shared/components/SectionHeader';
import { TextField } from '@/shared/components/TextField';
import { showToast } from '@/shared/components/Toast';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, space } from '@/shared/theme';
import type { Profile } from '../../domain/entities/Profile';

const banks = Object.values(BANK_BINS);

export function ProfileScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [bankBin, setBankBin] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const load = useAsyncAction();
  const save = useAsyncAction();
  const settings = useAsyncAction();
  const runLoad = load.run;

  useEffect(() => {
    void runLoad(async () => {
      const p = await container.profile.get.execute();
      setProfile(p);
      if (p.bankAccount) {
        setBankBin(p.bankAccount.bankBin);
        setAccountNumber(p.bankAccount.accountNumber);
        setAccountHolder(p.bankAccount.accountHolder);
      }
    });
  }, [runLoad]);

  const saveBank = async () => {
    const ok = await save.run(async () => {
      await container.profile.saveBankAccount.execute({ bankBin, accountNumber, accountHolder });
      return true;
    });
    if (ok) showToast('Đã lưu tài khoản nhận tiền');
  };

  const toggleNotifications = async (enabled: boolean) => {
    const updated = await settings.run(() =>
      container.profile.updateSettings.execute({ notificationsEnabled: enabled }),
    );
    if (updated) setProfile(updated);
  };

  return (
    <Screen tabBarSpace>
      <AppText variant="h1">Tài khoản</AppText>
      {profile ? (
        <Card>
          <ListRow
            leading={<Avatar id={profile.id} name={profile.displayName} size={52} />}
            title={profile.displayName}
            subtitle={profile.phone}
            trailing={
              <Button
                compact
                variant="soft"
                title="Mã QR"
                icon="grid"
                onPress={() => router.push('/friends/my-qr')}
              />
            }
          />
        </Card>
      ) : null}

      <SectionHeader title="Tài khoản nhận tiền" />
      <AppText variant="caption" color={colors.textSecondary}>
        Dùng để tạo mã VietQR khi bạn bè trả tiền cho bạn.
      </AppText>
      <ChipGroup>
        {banks.map((b) => (
          <Chip
            key={b.bin}
            label={b.name}
            selected={bankBin === b.bin}
            onPress={() => setBankBin(b.bin)}
          />
        ))}
      </ChipGroup>
      <TextField
        label="Số tài khoản"
        value={accountNumber}
        onChangeText={setAccountNumber}
        keyboardType="number-pad"
      />
      <TextField
        label="Tên chủ tài khoản"
        value={accountHolder}
        onChangeText={setAccountHolder}
        autoCapitalize="characters"
      />
      <ErrorText message={load.error ?? save.error} />
      <Button title="Lưu tài khoản" loading={save.loading} onPress={() => void saveBank()} />

      <SectionHeader title="Cài đặt" />
      <Card>
        <View style={styles.row}>
          <View style={styles.flex}>
            <AppText variant="bodyStrong">Thông báo</AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              Khoản chi mới, bạn bè báo đã chuyển tiền, kết quả xác nhận
            </AppText>
          </View>
          <Switch
            accessibilityLabel="Bật thông báo"
            value={profile?.notificationsEnabled ?? true}
            disabled={!profile || settings.loading}
            onValueChange={(v) => void toggleNotifications(v)}
            trackColor={{ true: colors.brand, false: colors.disabled }}
          />
        </View>
      </Card>
      <ErrorText message={settings.error} />
      <Button
        title="Đăng xuất"
        variant="ghost"
        icon="log-out"
        onPress={() => void dispatch(logout())}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
});
