import { useRouter } from 'expo-router';
import { useEffect } from 'react';

/** App ngân hàng mở link này khi chuyển xong: đóng lại ngay để về màn trả tiền đang mở bên dưới. */
export default function Route() {
  const router = useRouter();
  useEffect(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router]);
  return null;
}
