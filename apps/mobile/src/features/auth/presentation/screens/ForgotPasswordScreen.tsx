import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { container } from '@/core/di/container';
import { useAppDispatch, useAppSelector } from '@/core/store/hooks';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { CodeField } from '@/shared/components/CodeField';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { TextField } from '@/shared/components/TextField';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors } from '@/shared/theme';
import { clearAuthError, resetPassword } from '../../store/authSlice';

/** Quên mật khẩu: nhập số điện thoại, nhận mã qua email khôi phục rồi đặt mật khẩu mới. */
export function ForgotPasswordScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { status, error } = useAppSelector((s) => s.auth);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [sent, setSent] = useState(false);
  const send = useAsyncAction();

  // Lỗi nằm trong store dùng chung với màn đăng nhập nên phải xoá khi mở màn này.
  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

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
          <>
            <Button title="Đặt lại mật khẩu" loading={status === 'submitting'} onPress={submit} />
            <Button variant="ghost" title="Đổi số hoặc gửi lại mã" onPress={() => setSent(false)} />
          </>
        ) : (
          <Button title="Gửi mã" loading={send.loading} onPress={() => void sendCode()} />
        )
      }
    >
      {sent ? (
        <>
          <AppText variant="body" color={colors.textSecondary}>
            Nếu tài khoản {phone.trim()} đã thêm email khôi phục, mã 6 số vừa được gửi tới email đó.
            Không thấy thì xem cả mục thư rác.
          </AppText>
          <CodeField value={code} onChangeText={setCode} />
          <TextField
            label="Mật khẩu mới"
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
            autoComplete="new-password"
            placeholder="Ít nhất 8 ký tự"
            returnKeyType="done"
            onSubmitEditing={submit}
          />
          <ErrorText message={error} />
        </>
      ) : (
        <>
          <AppText variant="body" color={colors.textSecondary}>
            KeePay gửi mã tới email khôi phục bạn đã thêm trong mục Tài khoản. Chưa thêm email thì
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
