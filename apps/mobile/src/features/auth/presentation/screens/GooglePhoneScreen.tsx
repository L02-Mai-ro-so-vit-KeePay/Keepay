import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/core/store/hooks';
import { Button } from '@/shared/components/Button';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { TextField } from '@/shared/components/TextField';
import { useKeyboardVisible } from '@/shared/hooks/useKeyboardVisible';
import { googleRegister } from '../../store/authSlice';
import { AuthHeader } from '../components/AuthHeader';
import { LegalNote } from '../components/LegalNote';
import { useAuthForm } from '../useAuthForm';

/** Người vào bằng Google lần đầu: thêm số điện thoại là xong tài khoản. */
export function GooglePhoneScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const signUp = useAppSelector((s) => s.auth.googleSignUp);
  const signedIn = useAppSelector((s) => !!s.auth.user);
  const form = useAuthForm(['displayName', 'phone']);
  const [displayName, setDisplayName] = useState(signUp?.displayName ?? '');
  // Đang gõ thì chỉ giữ nút chính, nhường chỗ cho ô nhập.
  const typing = useKeyboardVisible();
  const [phone, setPhone] = useState('');
  // Tạo xong thì AuthGate chuyển về trang chủ, đừng giành quyền điều hướng.
  if (!signUp) return signedIn ? null : <Redirect href="/login" />;

  const submit = () =>
    void dispatch(googleRegister({ idToken: signUp.idToken, displayName, phone }));
  return (
    <Screen
      footer={
        <>
          <Button title="Hoàn tất" loading={form.submitting} onPress={submit} />
          {typing ? null : (
            <Button
              title="Quay lại đăng nhập"
              variant="ghost"
              onPress={() => router.replace('/login')}
            />
          )}
        </>
      }
    >
      <AuthHeader
        mood="register"
        title="Còn một bước"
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
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <ErrorText message={form.formError} />
      <LegalNote />
    </Screen>
  );
}
