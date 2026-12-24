import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/shared/components/AppText';
import { Card } from '@/shared/components/Card';
import { colors, space } from '@/shared/theme';
import { formatCurrency, formatSignedCurrency } from '@/shared/utils/formatCurrency';
import type { MyBalance } from '../../domain/myBalance';

/** Số tiền còn phải trả hoặc nhận trong nhóm; chạm để xem công nợ. */
export function MyBalanceCard({ mine, onOpenDebts }: { mine: MyBalance; onOpenDebts: () => void }) {
  const { open, pendingOut, pendingIn } = mine;
  const pending = pendingOut + pendingIn;
  return (
    <Card tone={open >= 0 ? 'positive' : 'negative'} onPress={onOpenDebts}>
      <View style={styles.row}>
        <View style={styles.main}>
          <AppText variant="caption" color={colors.textSecondary}>
            {open > 0
              ? 'Bạn sẽ nhận'
              : open < 0
                ? 'Bạn cần trả'
                : pending > 0
                  ? 'Không còn khoản cần chuyển'
                  : 'Bạn đã huề'}
          </AppText>
          <AppText variant="amountL" fit color={open >= 0 ? colors.positive : colors.negative}>
            {formatSignedCurrency(open)}
          </AppText>
          {pending > 0 ? (
            <AppText variant="caption" color={colors.textSecondary}>
              {formatCurrency(pending)} chờ xác nhận
            </AppText>
          ) : null}
        </View>
        <Feather name="arrow-right-circle" size={32} color={colors.brandText} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  main: { flex: 1 },
});
