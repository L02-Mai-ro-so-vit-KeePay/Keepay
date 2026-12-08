import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../theme';
import { AppText } from './AppText';

interface Props {
  icon: ComponentProps<typeof Feather>['name'];
  title: string;
  message?: string;
}

/** Trạng thái rỗng: nói rõ chưa có gì và gợi ý bước tiếp theo. */
export function EmptyState({ icon, title, message }: Props) {
  return (
    <View style={styles.box}>
      <View style={styles.icon}>
        <Feather name={icon} size={28} color={colors.brand} />
      </View>
      <AppText variant="title" align="center">
        {title}
      </AppText>
      {message ? (
        <AppText variant="caption" color={colors.textSecondary} align="center">
          {message}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: space.sm, paddingVertical: space.xxl },
  icon: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    backgroundColor: colors.positiveSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
