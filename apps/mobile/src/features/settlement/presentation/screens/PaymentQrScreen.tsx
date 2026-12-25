import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { markPushUseful } from '@/core/push/pushPrompt';
import { useAppSelector } from '@/core/store/hooks';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { SkeletonList } from '@/shared/components/Skeleton';
import { showToast } from '@/shared/components/Toast';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { hapticSuccess } from '@/shared/motion/haptics';
import { colors, space } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import type { PaymentQr } from '../../domain/entities/PaymentQr';
import { BankInfoCard } from '../components/BankInfoCard';
import { ReportPaidSheet } from '../components/ReportPaidSheet';
import { PayByBank } from '../components/PayByBank';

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
  const [reporting, setReporting] = useState(false);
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

  const markPaid = async (paid: number) => {
    if (!meId) return;
    const ok = await confirm.run(() =>
      container.settlement.record.execute(groupId, {
        fromUserId: meId,
        toUserId,
        amount: paid,
        expenseId,
      }),
    );
    if (ok) {
      hapticSuccess();
      setReporting(false);
      showToast(`Đã báo ${qr?.recipient.accountHolder ?? 'người nhận'}, chờ xác nhận`);
      markPushUseful();
      router.back();
    }
  };

  return (
    <Screen
      header={<TopBar title="Trả tiền" />}
      footer={
        qr ? (
          <Button
            variant="secondary"
            title="Tôi đã chuyển tiền"
            loading={confirm.loading}
            onPress={() => setReporting(true)}
          />
        ) : undefined
      }
    >
      <View style={styles.amount}>
        <AppText variant="caption" color={colors.textSecondary}>
          {qr ? `Chuyển cho ${qr.recipient.accountHolder}` : 'Số tiền'}
        </AppText>
        <AppText variant="amountL" fit>
          {formatCurrency(amount)}
        </AppText>
      </View>
      <ErrorText
        message={load.error ?? (reporting ? null : confirm.error)}
        onRetry={load.error ? () => reload() : undefined}
      />
      {!qr && load.loading ? <SkeletonList /> : null}
      {qr ? (
        <>
          <PayByBank qr={qr} onTransferred={() => void markPaid(amount)} />
          <BankInfoCard qr={qr} />
          <ReportPaidSheet
            visible={reporting}
            remaining={amount}
            recipientName={qr.recipient.accountHolder}
            loading={confirm.loading}
            error={confirm.error}
            onClose={() => setReporting(false)}
            onSubmit={(paid) => void markPaid(paid)}
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  amount: { alignItems: 'center', gap: space.xs, paddingVertical: space.md },
});
