import { StyleSheet, View } from 'react-native';
import { AppText } from '@/shared/components/AppText';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { colors, space } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import type { SplitDraft, SplitPreview } from '../../domain/splitDraft';

interface Props {
  total: number;
  draft: SplitDraft;
  preview: SplitPreview;
}

/** Dòng ngay trên nút Tiếp tục: đã chia đủ chưa, hoặc còn sai ở đâu. */
export function SplitStatus({ total, draft, preview }: Props) {
  const amounts = preview.splits.map((s) => s.amount);
  // Chia không hết thì vài người gánh thêm 1đ, nên không nói mọi người bằng nhau.
  const each = Math.min(...amounts) === Math.max(...amounts) ? 'Mỗi người' : 'Mỗi người khoảng';
  const ok =
    draft.mode === 'equal'
      ? `${each} ${formatCurrency(amounts.at(-1) ?? 0)}`
      : draft.mode === 'percent'
        ? 'Đủ 100%'
        : 'Còn lại 0đ';
  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <StatusBadge tone={preview.problem ? 'rejected' : 'done'} label={preview.problem ?? ok} />
      {preview.problem ? null : (
        <AppText variant="captionStrong" color={colors.textSecondary}>
          {draft.mode === 'equal' ? `${draft.selected.length} người` : formatCurrency(total)}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
});
