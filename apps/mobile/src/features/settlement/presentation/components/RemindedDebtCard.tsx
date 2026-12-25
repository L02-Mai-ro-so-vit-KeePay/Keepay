import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { colors, space, themed } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';

interface Props {
  amount: number;
  groupName: string;
  toUserId: string;
  toName: string;
  onPay: () => void;
}

/** Khoản nợ vừa được KeePay nhắc: thẻ viền nổi ở trang chủ của người nợ, không ghi ai đã nhắc. */
export function RemindedDebtCard({ amount, groupName, toUserId, toName, onPay }: Props) {
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <Feather name="bell" size={16} color={colors.action} />
        <AppText variant="captionStrong" style={styles.flex}>
          Còn một khoản chưa trả
        </AppText>
      </View>
      <View style={styles.row}>
        <Avatar id={toUserId} name={toName} />
        <View style={styles.flex}>
          <AppText variant="h2" fit>
            {formatCurrency(amount)}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
            Trả {toName}, {groupName}
          </AppText>
        </View>
        <Button compact variant="action" title="Trả ngay" onPress={onPay} />
      </View>
    </Card>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    card: { borderWidth: 2, borderColor: colors.action },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  }),
);
