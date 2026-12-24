import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { hapticLight } from '../motion/haptics';
import { duration, easeOut, useReduceMotion } from '../motion/motion';
import { colors, radius, size, space, themed } from '../theme';
import { AppText } from './AppText';

interface Props<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

const PADDING = space.xs;

/** Chọn một trong vài lựa chọn (cách chia tiền, tab trong nhóm); nền chọn trượt sang mục mới. */
export function SegmentedControl<T extends string>({ options, value, onChange }: Props<T>) {
  const reduce = useReduceMotion();
  const [trackWidth, setTrackWidth] = useState(0);
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const itemWidth = trackWidth > 0 ? (trackWidth - PADDING * 2) / options.length : 0;
  const offset = useRef(new Animated.Value(0)).current;
  const measured = useRef(false);

  useEffect(() => {
    if (itemWidth === 0) return;
    Animated.timing(offset, {
      toValue: index * itemWidth,
      // Lần đo đầu tiên đặt thẳng vào vị trí, không trượt từ mép trái.
      duration: reduce || !measured.current ? 0 : duration.base,
      easing: easeOut,
      useNativeDriver: true,
    }).start();
    measured.current = true;
  }, [index, itemWidth, offset, reduce]);

  return (
    <View
      style={styles.track}
      accessibilityRole="tablist"
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
    >
      {itemWidth > 0 ? (
        <Animated.View
          style={[styles.thumb, { width: itemWidth, transform: [{ translateX: offset }] }]}
        />
      ) : null}
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => {
              if (on) return;
              hapticLight();
              onChange(o.value);
            }}
            style={styles.item}
          >
            <AppText variant="labelSmall" color={on ? colors.onInverse : colors.ink}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    track: {
      flexDirection: 'row',
      backgroundColor: colors.subtle,
      borderRadius: radius.full,
      padding: PADDING,
    },
    thumb: {
      position: 'absolute',
      top: PADDING,
      bottom: PADDING,
      left: PADDING,
      borderRadius: radius.full,
      backgroundColor: colors.inverse,
    },
    item: {
      flex: 1,
      minHeight: size.touch,
      borderRadius: radius.full,
      alignItems: 'center',
      justifyContent: 'center',
    },
  }),
);
