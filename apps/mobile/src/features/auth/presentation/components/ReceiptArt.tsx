import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { colors, radius, shadow, space } from '@/shared/theme';

const rows = [colors.positiveSoft, colors.negativeSoft, colors.avatarLilac];

/** Minh hoạ hoá đơn chia nhiều người ở màn chào mừng; chỉ trang trí. */
export function ReceiptArt() {
  return (
    <View
      style={styles.stage}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={styles.sun} />
      <View style={styles.leaf} />
      <View style={styles.paper}>
        <View style={styles.row}>
          <View style={styles.logo}>
            <Feather name="plus" size={18} color={colors.onBrand} />
          </View>
          <View style={[styles.bar, styles.title]} />
        </View>
        <View style={styles.rule} />
        {rows.map((color) => (
          <View key={color} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: color }]} />
            <View style={styles.lines}>
              <View style={[styles.bar, styles.lineLong]} />
              <View style={[styles.bar, styles.lineShort]} />
            </View>
          </View>
        ))}
        <View style={styles.rule} />
        <View style={[styles.bar, styles.total]} />
      </View>
      <View style={styles.plus}>
        <Feather name="plus" size={32} color={colors.onBrand} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { width: 280, height: 270, alignItems: 'center', justifyContent: 'center' },
  sun: {
    position: 'absolute',
    right: 0,
    top: 20,
    width: 130,
    height: 130,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
  },
  leaf: {
    position: 'absolute',
    left: 10,
    bottom: 8,
    width: 64,
    height: 64,
    borderRadius: radius.full,
    backgroundColor: colors.positiveSoft,
  },
  paper: {
    width: 216,
    padding: space.lg,
    gap: space.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    transform: [{ rotate: '-4deg' }],
    ...shadow.floating,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  logo: {
    width: 28,
    height: 28,
    borderRadius: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand,
  },
  bar: { height: 8, borderRadius: radius.full },
  title: { flex: 1, backgroundColor: colors.ink },
  rule: { height: 1, backgroundColor: colors.subtle },
  dot: { width: 22, height: 22, borderRadius: radius.full },
  lines: { flex: 1, gap: space.xs },
  lineLong: { backgroundColor: colors.positiveSoft },
  lineShort: { width: '60%', backgroundColor: colors.subtle },
  total: { width: '50%', backgroundColor: colors.brand },
  plus: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    width: 64,
    height: 64,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.action,
  },
});
