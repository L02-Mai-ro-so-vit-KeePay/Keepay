import { useCallback, useRef } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { saveToPhotos } from '@/shared/utils/saveToPhotos';
import { sharePng } from '@/shared/utils/sharePng';

/** Chụp thẻ QR thành ảnh trong thư viện. */
export function useQrImage() {
  const ref = useRef<View>(null);
  const save = useCallback(
    async () =>
      saveToPhotos(await captureRef(ref, { format: 'png', quality: 1, fileName: 'KeePay-QR-' })),
    [],
  );
  const share = useCallback(
    async () => sharePng(await captureRef(ref, { format: 'png', quality: 1 }), 'Gửi ảnh QR'),
    [],
  );
  return { ref, save, share };
}

export type QrImage = ReturnType<typeof useQrImage>;
