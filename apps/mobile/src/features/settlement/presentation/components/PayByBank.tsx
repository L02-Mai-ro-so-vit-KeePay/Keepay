import { useCallback, useState } from 'react';
import { FirstGuide } from '@/features/guide/presentation/components/FirstGuide';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { Sheet } from '@/shared/components/Sheet';
import { colors } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import type { PaymentQr } from '../../domain/entities/PaymentQr';
import { useQrImage } from '../hooks/useQrImage';
import { useReturnFromBank } from '../hooks/useReturnFromBank';
import { OpenBankCard } from './OpenBankCard';
import { PaymentQrCard } from './PaymentQrCard';

interface Props {
  qr: PaymentQr;
  /** Người dùng nói đã chuyển khi quay lại từ app ngân hàng. */
  onTransferred: () => void;
}

/** Mở app ngân hàng để trả, kèm mã QR phòng khi link lỗi hoặc trả bằng máy khác. */
export function PayByBank({ qr, onTransferred }: Props) {
  const image = useQrImage();
  const [asking, setAsking] = useState(false);
  const leaveToBank = useReturnFromBank(useCallback(() => setAsking(true), []));

  return (
    <>
      <FirstGuide id="pay" />
      <OpenBankCard qr={qr} saveQrImage={image.save} onLeave={leaveToBank} />
      <AppText variant="caption" color={colors.textSecondary} align="center">
        Hoặc quét mã này bằng máy khác
      </AppText>
      <PaymentQrCard qr={qr} image={image} />
      <Sheet
        visible={asking}
        onClose={() => setAsking(false)}
        title={`Bạn đã chuyển ${formatCurrency(qr.amount)} cho ${qr.recipient.accountHolder} chưa?`}
      >
        <Button
          title="Đã chuyển"
          onPress={() => {
            setAsking(false);
            onTransferred();
          }}
        />
        <Button variant="ghost" title="Chưa chuyển" onPress={() => setAsking(false)} />
      </Sheet>
    </>
  );
}
