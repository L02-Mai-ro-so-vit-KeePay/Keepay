import { Feather } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useEffect, useRef, type ComponentProps } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { duration, easeOut, usePressScale, useReduceMotion } from '../motion/motion';
import { colors, radius, shadow, space } from '../theme';
import { AppText } from './AppText';

type IconName = ComponentProps<typeof Feather>['name'];

interface Props extends BottomTabBarProps {
  icons: Record<string, IconName>;
  /** Nút cam ở giữa luôn là "Ghi khoản chi"; không truyền thì ẩn. */
  onPlus?: () => void;
}

/** Icon tab; nền vàng của tab đang chọn hiện dần và nở ra thay vì bật tắt tức thì. */
function TabIcon({ name, focused }: { name: IconName; focused: boolean }) {
  const reduce = useReduceMotion();
  const on = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(on, {
      toValue: focused ? 1 : 0,
      duration: reduce ? 0 : duration.base,
      easing: easeOut,
      useNativeDriver: true,
    }).start();
  }, [focused, on, reduce]);
  const scaleX = on.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });
  return (
    <View style={styles.iconWrap}>
      <Animated.View style={[styles.iconOn, { opacity: on, transform: [{ scaleX }] }]} />
      <Feather name={name} size={20} color={focused ? colors.ink : colors.disabled} />
    </View>
  );
}

/** Thanh điều hướng nổi có NHÃN dưới mỗi icon; nút cam ở giữa. */
export function BottomNav({ state, descriptors, navigation, icons, onPlus }: Props) {
  const insets = useSafeAreaInsets();
  const plusPress = usePressScale(0.92);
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
        <TabIcon name={icons[route.name] ?? 'circle'} focused={focused} />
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
          onPressIn={plusPress.onPressIn}
          onPressOut={plusPress.onPressOut}
        >
          <Animated.View style={[styles.plus, { transform: [{ scale: plusPress.scale }] }]}>
            <Feather name="plus" size={28} color={colors.ink} />
          </Animated.View>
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
  iconOn: { ...StyleSheet.absoluteFill, borderRadius: radius.full, backgroundColor: colors.accent },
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
