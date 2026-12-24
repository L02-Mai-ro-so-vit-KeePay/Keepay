import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { useAppSelector } from '@/core/store/hooks';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { SkeletonList } from '@/shared/components/Skeleton';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { hapticSuccess } from '@/shared/motion/haptics';
import { colors, space } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { VietQRViewer } from '@/shared/vietqr/VietQRViewer';
import type { PaymentQr } from '../../domain/entities/PaymentQr';
import { BankInfoCard } from '../components/BankInfoCard';

interface Props {
  groupId: string;
  toUserId: string;
  amount: number;
  /** Có khi trả cho một khoản chi cụ thể: lần chuyển được gắn vào khoản đó. */
  expenseId?: string;
}

/** Mã VietQR đã điền sẵn số tiền + số tài khoản để chép; báo đã chuyển để người nhận xác nhận. */
export function PaymentQrScreen({ groupId, toUserId, amount, expenseId }: Props) {
  const router = useRouter();
  const meId = useAppSelector((s) => s.auth.user?.id);
  const [qr, setQr] = useState<PaymentQr | null>(null);
  const load = useAsyncAction();
  const confirm = useAsyncAction();

  const reload = useCallback(
    () =>
      load.run(async () =>
        setQr(await container.settlement.paymentQr.execute(groupId, { toUserId, amount })),
      ),
    [groupId, toUserId, amount, load.run],
  );
  useEffect(() => {
    void reload();
  }, [reload]);

  const markPaid = async () => {
    if (!meId) return;
    const ok = await confirm.run(() =>
      container.settlement.record.execute(groupId, {
        fromUserId: meId,
        toUserId,
        amount,
        expenseId,
      }),
    );
    if (ok) {
      hapticSuccess();
      router.back();
    }
  };

  return (
    <Screen
      header={<TopBar title="Quét mã để trả" />}
      footer={
        qr ? (
          <Button
            title="Tôi đã chuyển tiền"
            loading={confirm.loading}
            onPress={() => void markPaid()}
          />
        ) : undefined
      }
    >
      <View style={styles.amount}>
        <AppText variant="caption" color={colors.textSecondary}>
          {qr ? `Chuyển cho ${qr.recipient.accountHolder}` : 'Số tiền'}
        </AppText>
        <AppText variant="amountL">{formatCurrency(amount)}</AppText>
      </View>
      <ErrorText
        message={load.error ?? confirm.error}
        onRetry={load.error ? () => void reload() : undefined}
      />
      {!qr && load.loading ? <SkeletonList /> : null}
      {qr ? (
        <>
          <Card>
            <VietQRViewer value={qr.payload} />
            <AppText variant="caption" color={colors.textSecondary} align="center">
              Mở app ngân hàng, chọn quét QR. Số tiền và nội dung đã được điền sẵn.
            </AppText>
          </Card>
          <BankInfoCard recipient={qr.recipient} />
          <AppText variant="caption" color={colors.textSecondary} align="center">
            Chuyển xong, bấm “Tôi đã chuyển tiền” để người nhận xác nhận.
          </AppText>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  amount: { alignItems: 'center', gap: space.xs, paddingVertical: space.md },
});
