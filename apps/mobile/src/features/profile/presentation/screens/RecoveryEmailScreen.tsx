import { useRouter } from 'expo-router';
import { useState } from 'react';
import { container } from '@/core/di/container';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { CodeField } from '@/shared/components/CodeField';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { TextField } from '@/shared/components/TextField';
import { showToast } from '@/shared/components/Toast';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors } from '@/shared/theme';

/** Thêm hoặc đổi email khôi phục: nhập email và mật khẩu, rồi nhập mã gửi tới email đó. */
export function RecoveryEmailScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const act = useAsyncAction();

  const send = async () => {
    const ok = await act.run(() =>
      container.profile.startEmailChange.execute({ email, password }).then(() => true),
    );
    if (ok) {
      setCode('');
      setSent(true);
    }
  };
  const confirm = async () => {
    if (!(await act.run(() => container.profile.confirmEmail.execute(code)))) return;
    showToast('Đã lưu email khôi phục');
    router.back();
  };

  return (
    <Screen
      header={<TopBar title="Email khôi phục" />}
      footer={
        sent ? (
          <>
            <Button title="Xác nhận" loading={act.loading} onPress={() => void confirm()} />
            <Button
              variant="ghost"
              title="Sửa email hoặc gửi lại mã"
              onPress={() => setSent(false)}
            />
          </>
        ) : (
          <Button title="Gửi mã xác nhận" loading={act.loading} onPress={() => void send()} />
        )
      }
    >
      {sent ? (
        <>
          <AppText variant="body" color={colors.textSecondary}>
            Nhập mã 6 số vừa gửi tới {email.trim()}. Mã có hiệu lực trong 10 phút. Không thấy thì
            xem cả mục thư rác.
          </AppText>
          <CodeField value={code} onChangeText={setCode} onSubmitEditing={() => void confirm()} />
        </>
      ) : (
        <>
          <AppText variant="body" color={colors.textSecondary}>
            KeePay gửi mã tới email này khi bạn quên mật khẩu. Người khác không thấy email của bạn.
          </AppText>
          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
          />
          <TextField
            label="Mật khẩu hiện tại"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="current-password"
          />
        </>
      )}
      <ErrorText message={act.error} />
    </Screen>
  );
}
