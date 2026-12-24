import { container } from '@/core/di/container';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { ErrorText } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { showToast } from '@/shared/components/Toast';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';

export interface CancelTarget {
  settlementId: string;
  amount: number;
  recipientName: string;
}

interface Props {
  groupId: string;
  target: CancelTarget | null;
  onClose: () => void;
  onCancelled: () => void;
}

/** Hỏi lại trước khi rút lần báo chuyển, để người đã chuyển thật không huỷ nhầm. */
export function CancelReportSheet({ groupId, target, onClose, onCancelled }: Props) {
  const { loading, error, run } = useAsyncAction();

  const cancel = async (settlementId: string) => {
    const done = await run(() => container.settlement.cancel.execute(groupId, settlementId));
    if (!done) return;
    onClose();
    showToast('Đã huỷ báo chuyển');
    onCancelled();
  };

  return (
    <Sheet visible={!!target} onClose={onClose} title="Huỷ báo chuyển?">
      {target ? (
        <>
          <AppText variant="body" color={colors.textSecondary}>
            Chỉ huỷ khi bạn chưa chuyển {formatCurrency(target.amount)} cho {target.recipientName}.
            Khoản này sẽ quay lại phần bạn cần trả.
          </AppText>
          <ErrorText message={error} />
          <Button title="Giữ lại" onPress={onClose} />
          <Button
            variant="danger"
            title="Huỷ báo chuyển"
            loading={loading}
            onPress={() => void cancel(target.settlementId)}
          />
        </>
      ) : null}
    </Sheet>
  );
}
