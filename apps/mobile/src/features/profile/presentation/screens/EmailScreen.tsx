import { useRouter } from 'expo-router';
import { useState } from 'react';
import { container } from '@/core/di/container';
import { track } from '@/core/metrics/metrics';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { CodeField } from '@/shared/components/CodeField';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { TextField } from '@/shared/components/TextField';
import { showToast } from '@/shared/components/Toast';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors } from '@/shared/theme';

interface Props {
  /** Mở ngay sau khi đăng ký: không hỏi lại mật khẩu và cho để sau. */
  first?: boolean;
}

/** Xác nhận hoặc đổi email: nhập email, rồi nhập mã 6 số gửi tới email đó. */
export function EmailScreen({ first = false }: Props) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const act = useAsyncAction();

  const send = async () => {
    const ok = await act.run(() =>
      container.profile.startEmailChange
        .execute({ email, password: first ? undefined : password })
        .then(() => true),
    );
    if (ok) {
      setCode('');
      setSent(true);
    }
  };
  const confirm = async () => {
    if (!(await act.run(() => container.profile.confirmEmail.execute(code)))) return;
    showToast('Đã xác nhận email');
    router.back();
  };
  const later = () => {
    track('email_skipped');
    router.back();
  };

  return (
    <Screen
      header={<TopBar title="Xác nhận email" onBack={first ? null : undefined} />}
      footer={
        <>
          {sent ? (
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
          )}
          {first ? <Button variant="ghost" title="Để sau" onPress={later} /> : null}
        </>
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
            KeePay gửi mã 6 số tới email này. Email giúp bạn lấy lại mật khẩu và để bạn bè tìm thấy
            bạn.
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
          {first ? null : (
            <TextField
              label="Mật khẩu hiện tại"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="current-password"
            />
          )}
        </>
      )}
      <ErrorText message={act.error} />
    </Screen>
  );
}
