import { Feather } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/tabs';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, space } from '../theme';
import { AppText } from './AppText';

type IconName = ComponentProps<typeof Feather>['name'];

interface Props extends BottomTabBarProps {
  icons: Record<string, IconName>;
  /** Nút cam ở giữa luôn là "Ghi khoản chi"; không truyền thì ẩn. */
  onPlus?: () => void;
}

/** Thanh điều hướng nổi có NHÃN dưới mỗi icon; nút cam ở giữa. */
export function BottomNav({ state, descriptors, navigation, icons, onPlus }: Props) {
  const insets = useSafeAreaInsets();
  const tabs = state.routes.map((route, index) => {
    const focused = state.index === index;
    const label = descriptors[route.key]?.options.title ?? route.name;
    return (
      <Pressable
        key={route.key}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={label}
        onPress={() => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
        }}
        style={styles.tab}
      >
        <View style={[styles.iconWrap, focused && styles.iconOn]}>
          <Feather
            name={icons[route.name] ?? 'circle'}
            size={20}
            color={focused ? colors.ink : colors.disabled}
          />
        </View>
        <AppText variant="microLabel" color={focused ? colors.onBrand : colors.disabled}>
          {label}
        </AppText>
      </Pressable>
    );
  });
  const middle = Math.ceil(tabs.length / 2);
  return (
    <View style={[styles.bar, { marginBottom: insets.bottom + space.sm }]}>
      {tabs.slice(0, middle)}
      {onPlus ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ghi khoản chi"
          onPress={onPlus}
          style={({ pressed }) => [styles.plus, pressed && { opacity: 0.85 }]}
        >
          <Feather name="plus" size={28} color={colors.ink} />
        </Pressable>
      ) : null}
      {tabs.slice(middle)}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: space.screen,
    right: space.screen,
    bottom: 0,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: space.sm,
    ...shadow.floating,
  },
  tab: { alignItems: 'center', gap: 2, minWidth: 56 },
  iconWrap: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.full,
  },
  iconOn: { backgroundColor: colors.accent },
  plus: {
    width: 60,
    height: 60,
    borderRadius: radius.full,
    backgroundColor: colors.action,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.floating,
  },
});
