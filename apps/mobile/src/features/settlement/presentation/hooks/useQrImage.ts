import { useCallback, useRef } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { saveToPhotos } from '@/shared/utils/saveToPhotos';

/** Chụp thẻ QR thành ảnh trong thư viện. */
export function useQrImage() {
  const ref = useRef<View>(null);
  const save = useCallback(
    async () =>
      saveToPhotos(await captureRef(ref, { format: 'png', quality: 1, fileName: 'KeePay-QR-' })),
    [],
  );
  return { ref, save };
}

export type QrImage = ReturnType<typeof useQrImage>;
