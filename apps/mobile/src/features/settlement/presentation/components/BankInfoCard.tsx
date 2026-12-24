import { bankNameOf } from '@keepay/shared';
import { Feather } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { StyleSheet, View } from 'react-native';
import { BankLogo } from '@/shared/bank/BankLogo';
import { AppText } from '@/shared/components/AppText';
import { Card } from '@/shared/components/Card';
import { Disclosure } from '@/shared/components/Disclosure';
import { IconButton } from '@/shared/components/IconButton';
import { showToast } from '@/shared/components/Toast';
import { colors, space } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { transferContent } from '../../domain/bankApp';
import type { PaymentQr } from '../../domain/entities/PaymentQr';

function CopyButton({ label, value }: { label: string; value: string }) {
  const copy = async () => {
    await Clipboard.setStringAsync(value);
    showToast(`Đã sao chép ${label}`);
  };
  return (
    <IconButton tone="subtle" accessibilityLabel={`Sao chép ${label}`} onPress={() => void copy()}>
      <Feather name="copy" size={20} color={colors.brandText} />
    </IconButton>
  );
}

function CopyRow({ label, value, copied }: { label: string; value: string; copied?: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.main}>
        <AppText variant="caption" color={colors.textSecondary}>
          {label}
        </AppText>
        <AppText variant="title" selectable>
          {value}
        </AppText>
      </View>
      <CopyButton label={label.toLowerCase()} value={copied ?? value} />
    </View>
  );
}

/** Thông tin chuyển khoản tay, cho người không quét được QR (thiết kế 49). */
export function BankInfoCard({ qr, title }: { qr: PaymentQr; title?: string }) {
  const { recipient, amount } = qr;
  return (
    <Card>
      {title ? (
        <AppText variant="captionStrong" color={colors.textSecondary}>
          {title}
        </AppText>
      ) : null}
      <View style={styles.row}>
        <BankLogo bin={recipient.bankBin} size={44} />
        <View style={styles.main}>
          <AppText variant="bodyStrong">{bankNameOf(recipient.bankBin)}</AppText>
          <AppText variant="title" selectable>
            {recipient.accountNumber}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {recipient.accountHolder}
          </AppText>
        </View>
        <CopyButton label="số tài khoản" value={recipient.accountNumber} />
      </View>
      <Disclosure title="Xem chi tiết">
        <CopyRow label="Số tiền" value={formatCurrency(amount)} copied={String(amount)} />
        <CopyRow label="Nội dung" value={transferContent(qr.payload)} />
      </Disclosure>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  main: { flex: 1, gap: 2 },
});
