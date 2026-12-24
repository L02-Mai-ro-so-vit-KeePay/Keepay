import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, size, themed } from '../theme';

const bg = themed(() => ({
  positive: colors.positiveSoft,
  accent: colors.accentTile,
  negative: colors.negativeSoft,
  subtle: colors.subtle,
}));

/** Icon trong ô tròn ở đầu dòng cài đặt / thông tin; chỉ trang trí, không bấm được. */
export function IconTile({ children, tone }: { children: ReactNode; tone: keyof typeof bg }) {
  return <View style={[styles.tile, { backgroundColor: bg[tone] }]}>{children}</View>;
}

const styles = StyleSheet.create({
  tile: {
    width: size.touch,
    height: size.touch,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
