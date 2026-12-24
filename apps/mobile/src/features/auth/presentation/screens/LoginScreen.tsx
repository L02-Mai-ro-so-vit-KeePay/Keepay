import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/core/store/hooks';
import { Button } from '@/shared/components/Button';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { TextField } from '@/shared/components/TextField';
import { clearAuthError, login } from '../../store/authSlice';
import { AuthHeader } from '../components/AuthHeader';

export function LoginScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { status, error } = useAppSelector((s) => s.auth);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [hidingPassword, setHidingPassword] = useState(false);

  // Lỗi nằm trong store dùng chung với màn kia nên phải xoá khi mở màn này.
  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const submit = () => void dispatch(login({ phone, password }));

  return (
    <Screen
      footer={
        <>
          <Button title="Đăng nhập" loading={status === 'submitting'} onPress={submit} />
          <Button
            title="Chưa có tài khoản? Đăng ký"
            variant="ghost"
            onPress={() => router.replace('/register')}
          />
        </>
      }
    >
      <AuthHeader
        mood={hidingPassword ? 'shy' : 'login'}
        title="Chào mừng trở lại"
        subtitle="Đăng nhập để xem ai nợ ai trong nhóm."
      />
      <TextField
        label="Số điện thoại"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        placeholder="0901 234 567"
      />
      <TextField
        label="Mật khẩu"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        onFocus={() => setHidingPassword(true)}
        onBlur={() => setHidingPassword(false)}
        autoComplete="password"
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <ErrorText message={error} />
      <Button
        compact
        variant="ghost"
        title="Quên mật khẩu?"
        onPress={() => router.replace('/forgot-password')}
      />
    </Screen>
  );
}
