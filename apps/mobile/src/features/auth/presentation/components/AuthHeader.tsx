import { StyleSheet, View } from 'react-native';
import { AppText } from '@/shared/components/AppText';
import { colors, radius, space } from '@/shared/theme';

/** Logo chữ + lời chào dùng chung cho đăng nhập / đăng ký. */
export function AuthHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.logo}>
        <AppText variant="h2" color={colors.accent}>
          K
        </AppText>
      </View>
      <AppText variant="h1">{title}</AppText>
      <AppText variant="body" color={colors.textSecondary}>
        {subtitle}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm, marginTop: space.xxl, marginBottom: space.lg },
  logo: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.md,
  },
});
