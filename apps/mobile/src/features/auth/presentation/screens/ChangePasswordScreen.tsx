import { useRouter } from 'expo-router';
import { useState } from 'react';
import { container } from '@/core/di/container';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { TextField } from '@/shared/components/TextField';
import { showToast } from '@/shared/components/Toast';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors } from '@/shared/theme';

export function ChangePasswordScreen() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const save = useAsyncAction();

  const submit = async () => {
    const user = await save.run(() =>
      container.auth.changePassword.execute({ currentPassword, newPassword, repeat }),
    );
    if (!user) return;
    showToast('Đã đổi mật khẩu');
    router.back();
  };

  return (
    <Screen
      header={<TopBar title="Đổi mật khẩu" />}
      footer={<Button title="Lưu" loading={save.loading} onPress={() => void submit()} />}
    >
      <TextField
        label="Mật khẩu hiện tại"
        value={currentPassword}
        onChangeText={setCurrentPassword}
        secureTextEntry
        autoComplete="current-password"
      />
      <TextField
        label="Mật khẩu mới"
        value={newPassword}
        onChangeText={setNewPassword}
        secureTextEntry
        autoComplete="new-password"
        placeholder="Ít nhất 8 ký tự"
      />
      <TextField
        label="Nhập lại mật khẩu mới"
        value={repeat}
        onChangeText={setRepeat}
        secureTextEntry
        autoComplete="new-password"
      />
      <ErrorText message={save.error} />
      <AppText variant="caption" color={colors.textSecondary}>
        Đổi xong, các máy khác đang đăng nhập tài khoản này sẽ bị đăng xuất.
      </AppText>
    </Screen>
  );
}
