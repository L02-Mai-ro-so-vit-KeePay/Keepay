import * as Sharing from 'expo-sharing';
import { AppError } from '@/core/error/AppError';

export async function sharePng(uri: string, dialogTitle: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new AppError('Máy này không hỗ trợ chia sẻ ảnh');
  await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle });
}
