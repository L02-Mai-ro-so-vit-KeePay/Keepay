import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/core/store/hooks';
import { Button } from '@/shared/components/Button';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { TextField } from '@/shared/components/TextField';
import { clearAuthError, register } from '../../store/authSlice';
import { AuthHeader } from '../components/AuthHeader';

export function RegisterScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { status, error } = useAppSelector((s) => s.auth);
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [hidingPassword, setHidingPassword] = useState(false);

  // Lỗi nằm trong store dùng chung với màn kia nên phải xoá khi mở màn này.
  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  return (
    <Screen
      footer={
        <>
          <Button
            title="Tạo tài khoản"
            loading={status === 'submitting'}
            onPress={() => void dispatch(register({ phone, password, displayName }))}
          />
          <Button
            title="Đã có tài khoản? Đăng nhập"
            variant="ghost"
            onPress={() => router.replace('/login')}
          />
        </>
      }
    >
      <AuthHeader
        mood={hidingPassword ? 'shy' : 'register'}
        title="Tạo tài khoản"
        subtitle="Bạn bè tìm bạn bằng số điện thoại."
      />
      <TextField
        label="Tên hiển thị"
        value={displayName}
        onChangeText={setDisplayName}
        autoComplete="name"
        placeholder="Ví dụ: Minh Anh"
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
        label="Mật khẩu (tối thiểu 8 ký tự)"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        onFocus={() => setHidingPassword(true)}
        onBlur={() => setHidingPassword(false)}
        autoComplete="new-password"
      />
      <ErrorText message={error} />
    </Screen>
  );
}
