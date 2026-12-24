import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { Chip } from '@/shared/components/Chip';
import { ErrorText } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { TextField } from '@/shared/components/TextField';
import { colors, space } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';

interface Props {
  visible: boolean;
  /** Số tiền còn phải trả; chọn "một phần" thì không được vượt số này. */
  remaining: number;
  recipientName: string;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (amount: number) => void;
}

/** "Tôi đã chuyển" (thiết kế 19): báo đã chuyển đủ hoặc một phần, người nhận sẽ xác nhận. */
export function ReportPaidSheet({
  visible,
  remaining,
  recipientName,
  loading,
  error,
  onClose,
  onSubmit,
}: Props) {
  const [partial, setPartial] = useState(false);
  const [text, setText] = useState('');
  useEffect(() => {
    if (visible) {
      setPartial(false);
      setText('');
    }
  }, [visible]);

  const value = partial ? Number(text.replace(/\D/g, '')) || 0 : remaining;
  const invalid = value <= 0 || value > remaining;

  return (
    <Sheet visible={visible} onClose={onClose} title="Bạn đã chuyển bao nhiêu?">
      <View style={styles.chips}>
        <Chip
          label={`Đủ ${formatCurrency(remaining)}`}
          selected={!partial}
          onPress={() => setPartial(false)}
        />
        <Chip label="Một phần" selected={partial} onPress={() => setPartial(true)} />
      </View>
      {partial ? (
        <TextField
          label="Số tiền đã chuyển (đ)"
          keyboardType="number-pad"
          value={text}
          onChangeText={(t) => {
            const digits = t.replace(/\D/g, '');
            setText(digits ? Number(digits).toLocaleString('vi-VN') : '');
          }}
          error={value > remaining ? `Tối đa ${formatCurrency(remaining)}` : null}
          autoFocus
        />
      ) : null}
      <AppText variant="caption" color={colors.textSecondary}>
        {recipientName} sẽ nhận được thông báo và xác nhận đã nhận tiền.
      </AppText>
      <ErrorText message={error} />
      <Button
        title={`Báo đã chuyển ${formatCurrency(value)}`}
        disabled={invalid}
        loading={loading}
        onPress={() => onSubmit(value)}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({ chips: { flexDirection: 'row', gap: space.sm } });
