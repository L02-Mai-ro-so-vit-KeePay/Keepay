import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { duration, easeOut, useReduceMotion } from '../motion/motion';
import { colors, radius, themed } from '../theme';

/** Tiến độ thanh toán của một khoản chi; `value` từ 0 đến 1, chạy mượt khi giá trị đổi. */
export function ProgressBar({ value, onBrand }: { value: number; onBrand?: boolean }) {
  const reduce = useReduceMotion();
  const clamped = Math.min(1, Math.max(0, value));
  const progress = useRef(new Animated.Value(clamped)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: clamped,
      duration: reduce ? 0 : duration.slow,
      easing: easeOut,
      // Chiều rộng theo % không chạy được trên native driver.
      useNativeDriver: false,
    }).start();
  }, [clamped, progress, reduce]);

  return (
    <View
      style={[styles.track, onBrand && styles.trackOnBrand]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      <Animated.View
        style={[
          styles.fill,
          onBrand && styles.fillOnBrand,
          { width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) },
        ]}
      />
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    track: { flex: 1, height: 8, borderRadius: radius.full, backgroundColor: colors.subtle },
    fill: { height: 8, borderRadius: radius.full, backgroundColor: colors.brand },
    trackOnBrand: { backgroundColor: colors.brandStrong },
    fillOnBrand: { backgroundColor: colors.accent },
  }),
);
