import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useAppDispatch } from '@/core/store/hooks';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { TextField } from '@/shared/components/TextField';
import { colors } from '@/shared/theme';
import { register } from '../../store/authSlice';
import { useAuthForm } from '../useAuthForm';
import { AuthHeader } from '../components/AuthHeader';

function LegalLink({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <AppText
      variant="captionStrong"
      color={colors.brandText}
      accessibilityRole="link"
      onPress={onPress}
    >
      {title}
    </AppText>
  );
}

export function RegisterScreen() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const form = useAuthForm(['displayName', 'phone', 'password']);
  const [displayName, setDisplayName] = useState('');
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
      <AppText variant="caption" color={colors.textSecondary} align="center">
        Khi tạo tài khoản, bạn đồng ý với{' '}
        <LegalLink title="Điều khoản sử dụng" onPress={() => router.push('/legal/terms')} /> và{' '}
        <LegalLink
          title="Chính sách quyền riêng tư"
          onPress={() => router.push('/legal/privacy')}
        />
        .
      </AppText>
    </Screen>
  );
}
