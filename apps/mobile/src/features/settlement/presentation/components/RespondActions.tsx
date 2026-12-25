import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { ErrorText } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { showToast } from '@/shared/components/Toast';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { hapticSuccess } from '@/shared/motion/haptics';
import { colors, space } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { useAppRouter } from '@/shared/hooks/useAppRouter';
import { receivedRoute } from '../../domain/receivedRoute';

interface Props {
  groupId: string;
  settlementId: string;
  fromName: string;
  amount: number;
  /** Chỉ một nút nhỏ cuối dòng; muốn báo chưa nhận thì mở chi tiết. */
  compact?: boolean;
  /** Đã trả lời xong: nơi gọi gỡ thẻ hoặc tải lại. */
  onDone: (action: 'confirm' | 'reject') => void;
}

/** Người nhận trả lời một lần báo chuyển. Mỗi thẻ có trạng thái riêng nên bấm thẻ này không khoá thẻ khác. */
export function RespondActions({
  groupId,
  settlementId,
  fromName,
  amount,
  compact,
  onDone,
}: Props) {
  const router = useAppRouter();
  const [rejecting, setRejecting] = useState(false);
  const act = useAsyncAction({ toast: true });

  const respond = async (action: 'confirm' | 'reject') => {
    const done = await act.run(() =>
      container.settlement.respond.execute(groupId, settlementId, action),
    );
    if (!done) return;
    setRejecting(false);
    if (action === 'confirm') {
      hapticSuccess();
      router.push(receivedRoute(groupId, done));
    } else showToast(`Đã báo ${fromName} là bạn chưa nhận được`);
    onDone(action);
  };

  if (compact)
    return (
      <Button
        compact
        variant="secondary"
        title="Xác nhận"
        loading={act.loading}
        onPress={() => void respond('confirm')}
      />
    );
  return (
    <>
      <View style={styles.actions}>
        <Button
          compact
          icon="check"
          title={`Đã nhận ${formatCurrency(amount)}`}
          loading={act.loading && !rejecting}
          onPress={() => void respond('confirm')}
        />
        <Button
          compact
          variant="ghost"
          title="Chưa nhận được"
          disabled={act.loading}
          onPress={() => setRejecting(true)}
        />
      </View>
      <Sheet
        visible={rejecting}
        onClose={() => setRejecting(false)}
        title={`Chưa nhận được ${formatCurrency(amount)}?`}
      >
        <AppText variant="body" color={colors.textSecondary}>
          Nên xem lại lịch sử giao dịch trong app ngân hàng trước. {fromName} sẽ được báo và khoản
          nợ này hiện lại.
        </AppText>
        <ErrorText message={act.error} />
        <Button title="Để tôi kiểm tra lại" onPress={() => setRejecting(false)} />
        <Button
          variant="danger"
          title="Báo chưa nhận được"
          loading={act.loading}
          onPress={() => void respond('reject')}
        />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({ actions: { gap: space.xs } });
