import { useRouter } from 'expo-router';
import { SvgXml } from 'react-native-svg';
import { container } from '@/core/di/container';
import { track } from '@/core/metrics/metrics';
import { useAppDispatch, useAppSelector } from '@/core/store/hooks';
import { Button } from '@/shared/components/Button';
import { googleLogin } from '../../store/authSlice';

/** Logo Google phải giữ đúng bốn màu gốc theo quy định thương hiệu, nên không dùng màu của theme. */
const LOGO = `<svg viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;

/** Tự ẩn trên bản app chưa cấu hình đăng nhập bằng Google. */
export function GoogleButton() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const submitting = useAppSelector((s) => s.auth.status === 'submitting');
  const busy = useAppSelector((s) => !!s.auth.googleBusy);
  if (!container.auth.googleLogin.available) return null;

  const enter = async () => {
    const result = await dispatch(googleLogin())
      .unwrap()
      .catch(() => null);
    if (!result) return;
    if ('user' in result) track('login');
    else router.replace('/google-phone');
  };
  return (
    <Button
      variant="secondary"
      leading={<SvgXml xml={LOGO} width={20} height={20} />}
      title="Tiếp tục với Google"
      loading={busy}
      disabled={submitting && !busy}
      onPress={() => void enter()}
    />
  );
}
