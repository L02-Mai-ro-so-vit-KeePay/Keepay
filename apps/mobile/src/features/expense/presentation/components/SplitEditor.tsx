import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import type { GroupMember } from '@/features/group/domain/entities/Group';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Card } from '@/shared/components/Card';
import { SegmentedControl } from '@/shared/components/SegmentedControl';
import { colors, radius, space, type } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import type { SplitDraft, SplitMode, SplitPreview } from '../../domain/splitDraft';

const modes: { value: SplitMode; label: string }[] = [
  { value: 'equal', label: 'Chia đều' },
  { value: 'amount', label: 'Số tiền' },
  { value: 'percent', label: 'Theo %' },
];

interface Props {
  members: GroupMember[];
  meId: string;
  draft: SplitDraft;
  preview: SplitPreview;
  onChange: (d: SplitDraft) => void;
}

const digits = (t: string) => Number(t.replace(/\D/g, '')) || 0;

/** Bước chia tiền (thiết kế 12/14/15): đổi cách chia, sửa phần từng người, xem trước ngay. */
export function SplitEditor({ members, meId, draft, preview, onChange }: Props) {
  const shareOf = (id: string) => preview.splits.find((s) => s.userId === id)?.amount ?? 0;
  const toggle = (id: string) =>
    onChange({
      ...draft,
      selected: draft.selected.includes(id)
        ? draft.selected.filter((x) => x !== id)
        : [...draft.selected, id],
    });
  const setValue = (id: string, text: string) => {
    const v = Math.min(digits(text), draft.mode === 'percent' ? 100 : Number.MAX_SAFE_INTEGER);
    const key = draft.mode === 'percent' ? 'percents' : 'amounts';
    onChange({ ...draft, [key]: { ...draft[key], [id]: v } });
  };

  return (
    <>
      <SegmentedControl
        options={modes}
        value={draft.mode}
        onChange={(mode) => onChange({ ...draft, mode })}
      />
      <Card>
        {members.map((m) => {
          const name = m.id === meId ? `${m.displayName} (bạn)` : m.displayName;
          const on = draft.selected.includes(m.id);
          return (
            <View key={m.id} style={styles.row}>
              <Avatar id={m.id} name={m.displayName} size={40} />
              <View style={styles.main}>
                <AppText variant="bodyStrong" numberOfLines={1}>
                  {name}
                </AppText>
                {draft.mode !== 'amount' ? (
                  <AppText variant="caption" color={colors.textSecondary}>
                    {formatCurrency(shareOf(m.id))}
                  </AppText>
                ) : null}
              </View>
              {draft.mode === 'equal' ? (
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`Chia cho ${m.displayName}`}
                  onPress={() => toggle(m.id)}
                  style={[styles.check, on && styles.checkOn]}
                >
                  {on ? <Feather name="check" size={18} color={colors.onBrand} /> : null}
                </Pressable>
              ) : (
                <View style={styles.inputBox}>
                  <TextInput
                    accessibilityLabel={`Phần của ${m.displayName}`}
                    keyboardType="number-pad"
                    style={styles.input}
                    value={String(
                      (draft.mode === 'percent' ? draft.percents : draft.amounts)[m.id] || '',
                    )}
                    placeholder="0"
                    placeholderTextColor={colors.textSecondary}
                    onChangeText={(t) => setValue(m.id, t)}
                  />
                  <AppText variant="captionStrong" color={colors.textSecondary}>
                    {draft.mode === 'percent' ? '%' : 'đ'}
                  </AppText>
                </View>
              )}
            </View>
          );
        })}
      </Card>
      <AppText
        variant="captionStrong"
        align="center"
        color={preview.problem ? colors.negative : colors.brand}
      >
        {preview.problem ??
          (draft.mode === 'equal'
            ? `Mỗi người khoảng ${formatCurrency(preview.splits[0]?.amount ?? 0)}`
            : 'Đã chia đủ')}
      </AppText>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  main: { flex: 1, gap: 2 },
  check: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.disabled,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minWidth: 110,
    paddingHorizontal: space.md,
    borderRadius: radius.sm,
    backgroundColor: colors.subtle,
  },
  input: { flex: 1, textAlign: 'right', color: colors.ink, ...type.bodyStrong, paddingVertical: 6 },
});
