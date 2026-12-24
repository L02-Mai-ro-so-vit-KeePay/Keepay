import { AppText } from '@/shared/components/AppText';
import { Card } from '@/shared/components/Card';
import { colors } from '@/shared/theme';
import { VietQRViewer } from '@/shared/vietqr/VietQRViewer';

/** Mã VietQR kèm hướng dẫn quét, dùng ở màn trả tiền và chi tiết khoản chi. */
export function PaymentQrCard({ payload }: { payload: string }) {
  return (
    <Card>
      <VietQRViewer value={payload} />
      <AppText variant="caption" color={colors.textSecondary} align="center">
        Mở app ngân hàng, chọn quét QR. Số tiền và nội dung đã được điền sẵn.
      </AppText>
    </Card>
  );
}
