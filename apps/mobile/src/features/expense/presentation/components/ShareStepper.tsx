import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { AppText } from '@/shared/components/AppText';
import { colors, radius, size, space, type, themed } from '@/shared/theme';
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
      onPress={onPress}
      style={({ pressed }) => [styles.round, styles[tone], pressed && { opacity: 0.6 }]}
    >
      <Feather
        name={icon}
        size={18}
        color={
          tone === 'plain' ? colors.textSecondary : tone === 'accent' ? colors.onAccent : colors.ink
        }
      />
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
      <View style={[styles.box, locked && styles.boxLocked]}>
        <TextInput
          accessibilityLabel={`Phần của ${name}`}
          maxFontSizeMultiplier={1.3}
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

const styles = themed(() =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    round: {
      width: size.touch,
      height: size.touch,
      borderRadius: radius.full,
      alignItems: 'center',
      justifyContent: 'center',
    },
    subtle: { backgroundColor: colors.subtle },
    plain: { backgroundColor: 'transparent' },
    accent: { backgroundColor: colors.accent },
    box: {
      flex: 1,
      minHeight: size.touch,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.sm,
      borderWidth: 2,
      borderColor: colors.subtle,
      backgroundColor: colors.subtle,
    },
    boxLocked: { backgroundColor: colors.accentSoft, borderColor: colors.brandText },
    input: {
      ...type.labelSmall,
      padding: 0,
      textAlign: 'center',
      color: colors.ink,
      flex: 1,
    },
    percent: { flex: 0, width: 30, textAlign: 'right' },
  }),
);
