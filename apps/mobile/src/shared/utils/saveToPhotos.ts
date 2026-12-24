// Dùng bản legacy vì Expo Go chưa có native module của API mới, import vào là hỏng cả màn hình.
import { requestPermissionsAsync, saveToLibraryAsync } from 'expo-media-library/legacy';
import { AppError } from '@/core/error/AppError';

/** Lưu ảnh vào thư viện của máy. Chỉ xin quyền ghi, app không đọc ảnh có sẵn. */
export async function saveToPhotos(uri: string): Promise<void> {
  const { granted } = await requestPermissionsAsync(true);
  if (!granted)
    throw new AppError(
      'KeePay chưa có quyền lưu ảnh. Bật quyền trong Cài đặt của máy rồi thử lại.',
    );
  await saveToLibraryAsync(uri);
}
