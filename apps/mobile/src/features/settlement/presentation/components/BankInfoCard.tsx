import { bankNameOf } from '@keepay/shared';
import { Feather } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BankLogo } from '@/shared/bank/BankLogo';
import { AppText } from '@/shared/components/AppText';
import { Card } from '@/shared/components/Card';
import { IconButton } from '@/shared/components/IconButton';
import { colors, space } from '@/shared/theme';
import type { PaymentQr } from '../../domain/entities/PaymentQr';

interface Props {
  recipient: PaymentQr['recipient'];
  title?: string;
}

/** Thông tin chuyển khoản tay, cho người không quét được QR (thiết kế 49). */
export function BankInfoCard({ recipient, title }: Props) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await Clipboard.setStringAsync(recipient.accountNumber);
    setCopied(true);
  };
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
        <IconButton
          tone="subtle"
          accessibilityLabel="Sao chép số tài khoản"
          onPress={() => void copy()}
        >
          <Feather name={copied ? 'check' : 'copy'} size={20} color={colors.brand} />
        </IconButton>
      </View>
      {copied ? (
        <AppText variant="captionStrong" color={colors.brand}>
          Đã sao chép số tài khoản
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  main: { flex: 1, gap: 2 },
});
