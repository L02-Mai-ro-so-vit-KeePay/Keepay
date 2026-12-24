import { useState } from 'react';
import { container } from '@/core/di/container';
import { useAppDispatch } from '@/core/store/hooks';
import { logout } from '@/features/auth/store/authSlice';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { TextField } from '@/shared/components/TextField';
import { showToast } from '@/shared/components/Toast';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors } from '@/shared/theme';

export function DeleteAccountScreen() {
  const dispatch = useAppDispatch();
  const [password, setPassword] = useState('');
  const [confirming, setConfirming] = useState(false);
  const remove = useAsyncAction();

  const submit = async () => {
    setConfirming(false);
    const ok = await remove.run(() =>
      container.profile.deleteAccount.execute(password).then(() => true),
    );
    if (!ok) return;
    await dispatch(logout());
    showToast('Đã xoá tài khoản');
  };

  return (
    <Screen
      header={<TopBar title="Xoá tài khoản" />}
      footer={
        <Button
          variant="danger"
          title="Xoá tài khoản"
          disabled={!password}
          loading={remove.loading}
          onPress={() => setConfirming(true)}
        />
      }
    >
      <Card tone="accent">
        <AppText variant="bodyStrong">Không khôi phục lại được</AppText>
        <AppText variant="body">
          Tên, ảnh, số điện thoại, email, tài khoản ngân hàng và danh sách bạn bè của bạn bị xoá.
          Bạn rời mọi nhóm.
        </AppText>
      </Card>
      <AppText variant="body" color={colors.textSecondary}>
        Khoản chi và lần trả cũ vẫn còn trong nhóm với tên “Người dùng đã xoá”, để người khác xem
        lại được. Bạn cần trả và nhận hết nợ ở mọi nhóm trước khi xoá.
      </AppText>
      <TextField
        label="Mật khẩu hiện tại"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
      />
      <ErrorText message={remove.error} />
      <Sheet
        visible={confirming}
        onClose={() => setConfirming(false)}
        title="Xoá tài khoản vĩnh viễn?"
      >
        <Button variant="danger" title="Xoá vĩnh viễn" onPress={() => void submit()} />
        <Button title="Giữ tài khoản" onPress={() => setConfirming(false)} />
      </Sheet>
    </Screen>
  );
}
