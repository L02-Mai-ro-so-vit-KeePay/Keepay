import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useAppDispatch } from '@/core/store/hooks';
import { Button } from '@/shared/components/Button';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { TextField } from '@/shared/components/TextField';
import { useKeyboardVisible } from '@/shared/hooks/useKeyboardVisible';
import { register } from '../../store/authSlice';
import { useAuthForm } from '../useAuthForm';
import { AuthHeader } from '../components/AuthHeader';
import { GoogleButton } from '../components/GoogleButton';
import { LegalNote } from '../components/LegalNote';

export function RegisterScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const form = useAuthForm(['displayName', 'phone', 'password']);
  const [displayName, setDisplayName] = useState('');
  // Đang gõ thì chỉ giữ nút chính, nhường chỗ cho ô nhập.
  const typing = useKeyboardVisible();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [hidingPassword, setHidingPassword] = useState(false);

  return (
    <Screen
      footer={
        <>
          <Button
            title="Tạo tài khoản"
            loading={form.submitting}
            disabled={form.locked}
            onPress={() => void dispatch(register({ phone, password, displayName }))}
          />
          {typing ? null : (
            <>
              <GoogleButton />
              <Button
                title="Đã có tài khoản? Đăng nhập"
                variant="ghost"
                onPress={() => router.replace('/login')}
              />
            </>
          )}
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
        onChangeText={form.edit(setDisplayName)}
        error={form.errorOf('displayName')}
        autoComplete="name"
        placeholder="Ví dụ: Minh Anh"
      />
      <TextField
        label="Số điện thoại"
        value={phone}
        onChangeText={form.edit(setPhone)}
        error={form.errorOf('phone')}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        placeholder="0901 234 567"
      />
      <TextField
        label="Mật khẩu (tối thiểu 8 ký tự)"
        value={password}
        onChangeText={form.edit(setPassword)}
        error={form.errorOf('password')}
        secureTextEntry
        onFocus={() => setHidingPassword(true)}
        onBlur={() => setHidingPassword(false)}
        autoComplete="new-password"
      />
      <ErrorText message={form.formError} />
      <LegalNote />
    </Screen>
  );
}
