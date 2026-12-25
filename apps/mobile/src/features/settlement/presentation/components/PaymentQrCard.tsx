import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { IconButton } from '@/shared/components/IconButton';
import { ErrorText } from '@/shared/components/Screen';
import { showToast } from '@/shared/components/Toast';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, space, themed } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { VietQRViewer } from '@/shared/vietqr/VietQRViewer';
import type { PaymentQr } from '../../domain/entities/PaymentQr';
import type { QrImage } from '../hooks/useQrImage';

interface Props {
  qr: PaymentQr;
  image: QrImage;
}

/** Mã VietQR kèm nút lưu ảnh, vì người trả thường mở app ngân hàng trên chính máy này. */
export function PaymentQrCard({ qr, image }: Props) {
  const save = useAsyncAction();
  const share = useAsyncAction();

  const saveImage = () =>
    save.run(async () => {
      await image.save();
      showToast('Đã lưu mã QR vào thư viện ảnh');
    });

  return (
    <Card>
      {/* Ảnh lưu ghi cả tên và số tiền để không nhầm với mã khác trong thư viện. */}
      <View ref={image.ref} collapsable={false} style={styles.image}>
        <VietQRViewer value={qr.payload} />
        <AppText variant="bodyStrong" align="center" color={colors.onAccent}>
          {`${qr.recipient.accountHolder}\n${formatCurrency(qr.amount)}`}
        </AppText>
      </View>
      <View style={styles.actions}>
        <View style={styles.flex}>
          <Button
            variant="soft"
            icon="download"
            title="Lưu ảnh QR"
            loading={save.loading}
            onPress={() => void saveImage()}
          />
        </View>
        <IconButton
          tone="subtle"
          accessibilityLabel="Gửi ảnh QR sang app khác"
          loading={share.loading}
          onPress={() => void share.run(image.share)}
        >
          <Feather name="share-2" size={20} color={colors.brandText} />
        </IconButton>
      </View>
      <ErrorText message={save.error ?? share.error} />
    </Card>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    actions: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    image: { backgroundColor: colors.paper, padding: space.md, gap: space.xs },
  }),
);
