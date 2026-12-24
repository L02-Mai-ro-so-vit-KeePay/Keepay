import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { AppText } from '@/shared/components/AppText';
import { colors, radius, space, type } from '@/shared/theme';
import type { EditableMode } from '../../domain/splitDraft';

/** Bước nhảy của nút − / +. */
const STEP: Record<EditableMode, number> = { percent: 5, amount: 10_000 };

interface Props {
  mode: EditableMode;
  name: string;
  value: number;
  locked: boolean;
  onChange: (value: number) => void;
  onToggleLock: () => void;
}

function RoundButton({
  icon,
  label,
  onPress,
  tone = 'subtle',
  selected,
}: {
  icon: ComponentProps<typeof Feather>['name'];
  label: string;
  onPress: () => void;
  tone?: 'subtle' | 'plain' | 'accent';
  selected?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      hitSlop={{ top: 6, bottom: 6, left: 3, right: 3 }}
      onPress={onPress}
      style={({ pressed }) => [styles.round, styles[tone], pressed && { opacity: 0.6 }]}
    >
      <Feather name={icon} size={18} color={tone === 'plain' ? colors.textSecondary : colors.ink} />
    </Pressable>
  );
}

/** Chỉnh phần của một người: bấm − / +, gõ thẳng số, hoặc khoá để giữ nguyên. */
export function ShareStepper({ mode, name, value, locked, onChange, onToggleLock }: Props) {
  const step = STEP[mode];
  return (
    <View style={styles.row}>
      <RoundButton
        icon="minus"
        label={`Giảm phần của ${name}`}
        onPress={() => onChange(value - step)}
      />
      <View style={[styles.box, mode === 'amount' && styles.wide, locked && styles.boxLocked]}>
        <TextInput
          accessibilityLabel={`Phần của ${name}`}
          keyboardType="number-pad"
          selectTextOnFocus
          value={value.toLocaleString('vi-VN')}
          onChangeText={(t) => onChange(Number(t.replace(/\D/g, '')) || 0)}
          style={[styles.input, mode === 'percent' && styles.percent]}
        />
        {mode === 'percent' ? <AppText variant="labelSmall">%</AppText> : null}
      </View>
      <RoundButton
        icon="plus"
        label={`Tăng phần của ${name}`}
        onPress={() => onChange(value + step)}
      />
      <RoundButton
        icon={locked ? 'lock' : 'unlock'}
        tone={locked ? 'accent' : 'plain'}
        selected={locked}
        label={locked ? `Mở khoá phần của ${name}` : `Khoá phần của ${name}`}
        onPress={onToggleLock}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  round: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtle: { backgroundColor: colors.subtle },
  plain: { backgroundColor: 'transparent' },
  accent: { backgroundColor: colors.accent },
  box: {
    width: 60,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.subtle,
    backgroundColor: colors.subtle,
  },
  wide: { width: 92 },
  boxLocked: { backgroundColor: colors.accentSoft, borderColor: colors.brand },
  input: {
    ...type.labelSmall,
    padding: 0,
    textAlign: 'center',
    color: colors.ink,
    flex: 1,
  },
  percent: { flex: 0, width: 30, textAlign: 'right' },
});
