import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { ErrorText } from '@/shared/components/Screen';
import { showToast } from '@/shared/components/Toast';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, space } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { saveToPhotos } from '@/shared/utils/saveToPhotos';
import { VietQRViewer } from '@/shared/vietqr/VietQRViewer';
import type { PaymentQr } from '../../domain/entities/PaymentQr';

/** Mã VietQR kèm nút lưu ảnh, vì người trả thường mở app ngân hàng trên chính máy này. */
export function PaymentQrCard({ qr }: { qr: PaymentQr }) {
  const image = useRef<View>(null);
  const save = useAsyncAction();

  const saveImage = () =>
    save.run(async () => {
      await saveToPhotos(
        await captureRef(image, { format: 'png', quality: 1, fileName: 'KeePay-QR-' }),
      );
      showToast('Đã lưu mã QR vào thư viện ảnh');
    });

  return (
    <Card>
      {/* Ảnh lưu ghi cả tên và số tiền để không nhầm với mã khác trong thư viện. */}
      <View ref={image} collapsable={false} style={styles.image}>
        <VietQRViewer value={qr.payload} />
        <AppText variant="bodyStrong" align="center">
          {qr.recipient.accountHolder} · {formatCurrency(qr.amount)}
        </AppText>
      </View>
      <Button
        variant="soft"
        icon="download"
        title="Lưu ảnh QR"
        loading={save.loading}
        onPress={() => void saveImage()}
      />
      <ErrorText message={save.error} />
      <AppText variant="caption" color={colors.textSecondary} align="center">
        Lưu ảnh, mở app ngân hàng, chọn quét QR rồi lấy ảnh từ thư viện. Số tiền và nội dung đã được
        điền sẵn.
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  image: { backgroundColor: colors.surface, padding: space.md, gap: space.xs },
});
