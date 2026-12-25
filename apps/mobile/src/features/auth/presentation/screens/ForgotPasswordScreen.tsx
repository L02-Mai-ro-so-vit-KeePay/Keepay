import { useRouter } from 'expo-router';
import { useState } from 'react';
import { container } from '@/core/di/container';
import { useAppDispatch } from '@/core/store/hooks';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { CodeField } from '@/shared/components/CodeField';
import { CodeSentNote } from '@/shared/components/CodeSentNote';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { TextField } from '@/shared/components/TextField';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors } from '@/shared/theme';
import { clearAuthError, resetPassword } from '../../store/authSlice';
import { useAuthForm } from '../useAuthForm';

/** Quên mật khẩu: nhập số điện thoại, nhận mã qua email rồi đặt mật khẩu mới. */
export function ForgotPasswordScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const form = useAuthForm(['newPassword']);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [sent, setSent] = useState(false);
  const send = useAsyncAction();

  const sendCode = async () => {
    dispatch(clearAuthError());
    const ok = await send.run(() => container.auth.forgotPassword.execute(phone).then(() => true));
    if (ok) {
      setCode('');
      setSent(true);
    }
  };
  // Đặt lại xong là đăng nhập luôn, AuthGate tự chuyển về trang chủ.
  const submit = () => void dispatch(resetPassword({ phone, code, newPassword }));

  return (
    <Screen
      header={<TopBar title="Quên mật khẩu" onBack={() => router.replace('/login')} />}
      footer={
        sent ? (
          <Button title="Đặt lại mật khẩu" loading={form.submitting} onPress={submit} />
        ) : (
          <Button title="Gửi mã" loading={send.loading} onPress={() => void sendCode()} />
        )
      }
    >
      {sent ? (
        <>
          <CodeSentNote label="Mã 6 số gửi tới email của tài khoản" to={phone.trim()} />
          <CodeField value={code} onChangeText={setCode} />
          <AppText variant="caption" color={colors.textSecondary}>
            Tài khoản chưa xác nhận email thì không nhận được mã.
          </AppText>
          <TextField
            label="Mật khẩu mới"
            value={newPassword}
            onChangeText={form.edit(setNewPassword)}
            error={form.errorOf('newPassword')}
            secureTextEntry
            autoComplete="new-password"
            placeholder="Ít nhất 8 ký tự"
            returnKeyType="done"
            onSubmitEditing={submit}
          />
          <ErrorText message={form.formError} />
          <Button
            compact
            variant="ghost"
            title="Đổi số hoặc gửi lại mã"
            onPress={() => setSent(false)}
          />
        </>
      ) : (
        <>
          <AppText variant="body" color={colors.textSecondary}>
            KeePay gửi mã tới email bạn đã xác nhận trong mục Tài khoản. Chưa xác nhận email thì
            không lấy lại mật khẩu được.
          </AppText>
          <TextField
            label="Số điện thoại"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            autoComplete="tel"
            placeholder="0901 234 567"
          />
          <ErrorText message={send.error} />
        </>
      )}
    </Screen>
  );
}
