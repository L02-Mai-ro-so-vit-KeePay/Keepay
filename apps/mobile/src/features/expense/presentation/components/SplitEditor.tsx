import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import type { GroupMember } from '@/features/group/domain/entities/Group';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Banner } from '@/shared/components/Banner';
import { Card } from '@/shared/components/Card';
import { Chip, ChipGroup } from '@/shared/components/Chip';
import { SegmentedControl } from '@/shared/components/SegmentedControl';
import { colors, radius, space, themed } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import {
  clearLocks,
  doubleSharePercent,
  isLocked,
  lockShare,
  resolveShares,
  toggleParticipant,
  unlockShare,
  type SplitDraft,
  type SplitMode,
  type SplitPreview,
} from '../../domain/splitDraft';
import { ShareStepper } from './ShareStepper';
import { SplitBar } from './SplitBar';

const modes: { value: SplitMode; label: string }[] = [
  { value: 'equal', label: 'Chia đều' },
  { value: 'amount', label: 'Số tiền' },
  { value: 'percent', label: 'Theo %' },
];

const hints = {
  percent: 'Bấm ổ khoá để giữ % của một người, phần còn lại tự chia đều.',
  amount: 'Gõ số tiền từng người. Người chưa khoá sẽ tự gánh phần còn lại.',
};

interface Props {
  total: number;
  members: GroupMember[];
  meId: string;
  draft: SplitDraft;
  preview: SplitPreview;
  onChange: (d: SplitDraft) => void;
}

/** Bước chia tiền (thiết kế 12/14/15): đổi cách chia, sửa phần từng người, xem trước ngay. */
export function SplitEditor({ total, members, meId, draft, preview, onChange }: Props) {
  const { mode } = draft;
  const nameOf = (m: GroupMember) => (m.id === meId ? 'Bạn' : m.displayName);
  const shares = mode === 'equal' ? {} : resolveShares(total, draft, mode);
  const splitAmount = (id: string) => preview.splits.find((s) => s.userId === id)?.amount;
  const valueOf = (id: string) => (mode === 'equal' ? (splitAmount(id) ?? 0) : (shares[id] ?? 0));

  const captionOf = (id: string) => {
    if (mode === 'amount') return `${Math.round((valueOf(id) / total) * 100)}%`;
    // Tổng % chưa đủ 100 thì chưa có số chia chính thức, hiện số ước tính.
    const amount =
      splitAmount(id) ?? (mode === 'percent' ? Math.round((total * valueOf(id)) / 100) : 0);
    return formatCurrency(amount);
  };

  const lockedCount = Object.keys(draft.percents).length;
  const doubled = doubleSharePercent(new Set([...draft.selected, meId]).size);
  const isDoubled = lockedCount === 1 && draft.percents[meId] === doubled;

  return (
    <>
      <SegmentedControl
        options={modes}
        value={mode}
        onChange={(next) => onChange({ ...draft, mode: next })}
      />
      <SplitBar
        parts={members.map((m) => ({ id: m.id, name: nameOf(m), weight: valueOf(m.id) }))}
      />

      {mode === 'percent' ? (
        <ChipGroup>
          <Chip
            label="Chia đều"
            selected={lockedCount === 0}
            onPress={() => onChange(clearLocks(draft, 'percent'))}
          />
          {members.length > 1 ? (
            <Chip
              label="Tôi trả ×2"
              selected={isDoubled}
              onPress={() =>
                onChange(lockShare(clearLocks(draft, 'percent'), 'percent', meId, doubled, total))
              }
            />
          ) : null}
        </ChipGroup>
      ) : null}

      {mode !== 'equal' ? (
        preview.problem ? (
          <Banner
            tone="error"
            message={preview.problem}
            actionLabel="Tự cân bằng"
            onAction={() => onChange(clearLocks(draft, mode))}
          />
        ) : (
          <View style={styles.hint}>
            <Feather name="lock" size={16} color={colors.ink} />
            <AppText variant="caption" style={styles.flex}>
              {hints[mode]}
            </AppText>
          </View>
        )
      ) : null}

      <View style={styles.list}>
        {members.map((m) => {
          const name = nameOf(m);
          const on = draft.selected.includes(m.id);
          const row = (
            <>
              <View style={styles.row}>
                <Avatar id={m.id} name={m.displayName} size={mode === 'equal' ? 48 : 40} />
                <View style={styles.main}>
                  <AppText variant="bodyStrong" numberOfLines={1}>
                    {name}
                  </AppText>
                  <AppText
                    variant="captionStrong"
                    color={valueOf(m.id) > 0 ? colors.brandText : colors.textSecondary}
                    numberOfLines={1}
                  >
                    {captionOf(m.id)}
                  </AppText>
                </View>
                {mode === 'equal' ? (
                  <View style={[styles.check, on && styles.checkOn]}>
                    {on ? <Feather name="check" size={18} color={colors.onBrand} /> : null}
                  </View>
                ) : null}
              </View>
              {mode === 'equal' ? null : (
                <ShareStepper
                  mode={mode}
                  name={name}
                  value={valueOf(m.id)}
                  locked={isLocked(draft, mode, m.id)}
                  onChange={(v) => onChange(lockShare(draft, mode, m.id, v, total))}
                  onToggleLock={() =>
                    onChange(
                      isLocked(draft, mode, m.id)
                        ? unlockShare(draft, mode, m.id)
                        : lockShare(draft, mode, m.id, valueOf(m.id), total),
                    )
                  }
                />
              )}
            </>
          );
          return (
            <Card
              key={m.id}
              style={styles.card}
              onPress={
                mode === 'equal' ? () => onChange(toggleParticipant(draft, m.id)) : undefined
              }
              accessibilityLabel={`${name}, ${on ? 'có tham gia' : 'không tham gia'}, ${captionOf(m.id)}`}
            >
              {row}
            </Card>
          );
        })}
      </View>
      {mode === 'equal' ? (
        <AppText variant="caption" color={colors.textSecondary}>
          Bỏ chọn người không tham gia khoản này.
        </AppText>
      ) : null}
    </>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    list: { gap: space.sm },
    card: { padding: space.md },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    main: { flex: 1 },
    hint: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      padding: space.md,
      borderRadius: radius.md,
      backgroundColor: colors.subtle,
    },
    check: {
      width: 28,
      height: 28,
      borderRadius: radius.full,
      borderWidth: 2,
      borderColor: colors.disabled,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  }),
);
