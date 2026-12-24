import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { AppError } from '@/core/error/AppError';

export type PhotoSource = 'camera' | 'library';

interface Options {
  /** Ảnh rộng hơn mức này thì thu nhỏ trước khi gửi. */
  maxWidth: number;
  /** Cho người dùng cắt ảnh vuông. */
  square?: boolean;
}

const JPEG_QUALITY = 0.7;

/** Chụp hoặc chọn một ảnh rồi nén thành JPEG; null nếu người dùng thôi. */
export async function pickPhoto(
  source: PhotoSource,
  { maxWidth, square }: Options,
): Promise<string | null> {
  if (source === 'camera') {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) throw new AppError('Cần quyền camera để chụp. Bạn có thể chọn ảnh có sẵn.');
  }
  try {
    const opts: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'],
      quality: 1,
      ...(square ? { allowsEditing: true, aspect: [1, 1] } : {}),
    };
    const res =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(opts)
        : await ImagePicker.launchImageLibraryAsync(opts);
    const asset = res.canceled ? undefined : res.assets[0];
    if (!asset) return null;
    const out = await manipulateAsync(
      asset.uri,
      asset.width > maxWidth ? [{ resize: { width: maxWidth } }] : [],
      { compress: JPEG_QUALITY, format: SaveFormat.JPEG },
    );
    return out.uri;
  } catch {
    throw new AppError('Không mở được ảnh, thử lại nhé.');
  }
}
