import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useAppDispatch } from '@/core/store/hooks';
import { Button } from '@/shared/components/Button';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { TextField } from '@/shared/components/TextField';
import { useKeyboardVisible } from '@/shared/hooks/useKeyboardVisible';
import { login } from '../../store/authSlice';
import { useAuthForm } from '../useAuthForm';
import { AuthHeader } from '../components/AuthHeader';
import { GoogleButton } from '../components/GoogleButton';

export function LoginScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const form = useAuthForm(['phone', 'password']);
  // Đang gõ thì chỉ giữ nút chính, nhường chỗ cho ô nhập.
  const typing = useKeyboardVisible();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [hidingPassword, setHidingPassword] = useState(false);

  const submit = () => void dispatch(login({ phone, password }));

  return (
    <Screen
      footer={
        <>
          <Button
            title="Đăng nhập"
            loading={form.submitting}
            disabled={form.locked}
            onPress={submit}
          />
          {typing ? null : (
            <>
              <GoogleButton />
              <Button
                title="Chưa có tài khoản? Đăng ký"
                variant="ghost"
                onPress={() => router.replace('/register')}
              />
            </>
          )}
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
        onChangeText={form.edit(setPhone)}
        error={form.errorOf('phone')}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        placeholder="0901 234 567"
      />
      <TextField
        label="Mật khẩu"
        value={password}
        onChangeText={form.edit(setPassword)}
        error={form.errorOf('password')}
        secureTextEntry
        onFocus={() => setHidingPassword(true)}
        onBlur={() => setHidingPassword(false)}
        autoComplete="password"
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <ErrorText message={form.formError} />
      <Button
        compact
        variant="ghost"
        title="Quên mật khẩu?"
        onPress={() => router.replace('/forgot-password')}
      />
    </Screen>
  );
}
