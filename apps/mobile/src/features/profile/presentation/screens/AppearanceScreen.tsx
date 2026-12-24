import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { BRAND_LABELS, MODE_NAMES, THEME_MODES } from '@/core/theme/themeChoice';
import { isDarkTheme, setTheme, useThemePreference } from '@/core/theme/themePreference';
import { AppText } from '@/shared/components/AppText';
import { Screen } from '@/shared/components/Screen';
import { SegmentedControl } from '@/shared/components/SegmentedControl';
import { TopBar } from '@/shared/components/TopBar';
import { hapticLight } from '@/shared/motion/haptics';
import { colors, radius, space, themed } from '@/shared/theme';
import { BRAND_NAMES, paletteOf } from '@/shared/theme/palettes';

/** Chọn sáng, tối hoặc theo máy, và màu chủ đạo. Đổi là thấy ngay trên cả app. */
export function AppearanceScreen() {
  const theme = useThemePreference();
  const scheme = isDarkTheme() ? 'dark' : 'light';
  return (
    <Screen header={<TopBar title="Giao diện" />}>
      <AppText variant="title">Chế độ</AppText>
      <SegmentedControl
        options={THEME_MODES.map((value) => ({ value, label: MODE_NAMES[value] }))}
        value={theme.mode}
        onChange={(mode) => setTheme({ ...theme, mode })}
      />
      <AppText variant="title">Màu chủ đạo</AppText>
      <View style={styles.brands}>
        {BRAND_NAMES.map((brand) => {
          const on = brand === theme.brand;
          return (
            <Pressable
              key={brand}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={BRAND_LABELS[brand]}
              onPress={() => {
                if (on) return;
                hapticLight();
                setTheme({ ...theme, brand });
              }}
              style={[styles.brand, on && styles.brandOn]}
            >
              <View style={[styles.swatch, { backgroundColor: paletteOf(scheme, brand).brand }]}>
                {on ? <Feather name="check" size={22} color={colors.onBrand} /> : null}
              </View>
              <AppText variant="labelSmall" align="center">
                {BRAND_LABELS[brand]}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    brands: { flexDirection: 'row', gap: space.sm },
    brand: {
      flex: 1,
      alignItems: 'center',
      gap: space.sm,
      padding: space.md,
      borderRadius: radius.lg,
      borderWidth: 2,
      borderColor: colors.subtle,
      backgroundColor: colors.surface,
    },
    brandOn: { borderColor: colors.brandText },
    swatch: {
      width: 52,
      height: 52,
      borderRadius: radius.full,
      alignItems: 'center',
      justifyContent: 'center',
    },
  }),
);
