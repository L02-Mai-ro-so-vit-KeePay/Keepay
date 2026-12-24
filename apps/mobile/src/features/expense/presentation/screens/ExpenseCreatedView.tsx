import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { Screen } from '@/shared/components/Screen';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { Tam } from '@/shared/components/Tam';
import { colors, space, themed } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import type { Expense } from '../../domain/entities/Expense';
import { debtorsOf } from '../../domain/expenseStats';

interface Props {
  expense: Expense;
  meId: string;
  nameOf: (id: string) => string;
  /** Tôi là người nhận tiền nhưng chưa có tài khoản ngân hàng. */
  bankMissing: boolean;
  onAddBank: () => void;
  onOpenExpense: () => void;
  onDone: () => void;
}

/** Bước cuối khi ghi khoản chi (thiết kế 17): ai phải trả bao nhiêu. */
export function ExpenseCreatedView({
  expense,
  meId,
  nameOf,
  bankMissing,
  onAddBank,
  onOpenExpense,
  onDone,
}: Props) {
  const debtors = debtorsOf(expense);
  const friends = debtors.filter((s) => s.userId !== meId).length;
  return (
    <Screen
      brand
      footer={
        <>
          <Button variant="accent" title="Về nhóm" onPress={onDone} />
          {bankMissing ? (
            <Button
              variant="ghostOnBrand"
              icon="plus"
              title="Thêm tài khoản nhận tiền"
              onPress={onAddBank}
            />
          ) : (
            <Button variant="ghostOnBrand" title="Xem khoản chi" onPress={onOpenExpense} />
          )}
        </>
      }
    >
      <View style={styles.head}>
        <Tam mood="split" size={150} pop />
        <AppText variant="h1" color={colors.onBrand}>
          Xong!{'\n'}
          {friends > 0 ? `Đã chia cho ${friends} bạn.` : 'Đã ghi khoản chi.'}
        </AppText>
      </View>
      <Card style={styles.card}>
        <View style={styles.row}>
          <AppText variant="title" style={styles.flex} numberOfLines={2}>
            {expense.description}
          </AppText>
          <AppText variant="title">{formatCurrency(expense.amount)}</AppText>
        </View>
        {debtors.map((s) => (
          <View key={s.userId} style={styles.row}>
            <Avatar id={s.userId} name={nameOf(s.userId)} size={36} />
            <AppText variant="bodyStrong" style={styles.flex} numberOfLines={1}>
              {s.userId === meId ? 'Bạn' : nameOf(s.userId)}
            </AppText>
            <View>
              <StatusBadge tone="pending" label="Chờ trả" />
            </View>
            <AppText variant="title">{formatCurrency(s.amount)}</AppText>
          </View>
        ))}
        {debtors.length > 0 ? (
          <>
            <View style={styles.rule} />
            <View style={styles.row}>
              <MaterialCommunityIcons
                name={bankMissing ? 'alert-circle-outline' : 'qrcode'}
                size={22}
                color={bankMissing ? colors.negative : colors.ink}
              />
              <AppText variant="caption" color={colors.textSecondary} style={styles.flex}>
                {bankMissing
                  ? 'Bạn chưa thêm tài khoản ngân hàng, nên mọi người chưa có mã QR để trả bạn.'
                  : 'Mở khoản chi này trong KeePay để lấy mã VietQR và chuyển tiền.'}
              </AppText>
            </View>
          </>
        ) : null}
      </Card>
    </Screen>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    head: { gap: space.xl, paddingTop: space.xxl, paddingBottom: space.sm },
    card: { padding: space.screen, gap: space.md },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    flex: { flex: 1 },
    rule: { height: 1, backgroundColor: colors.subtle },
  }),
);
