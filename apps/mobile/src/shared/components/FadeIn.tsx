import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { duration, easeOut, useReduceMotion } from '../motion/motion';
import { space } from '../theme';

/** Nội dung mới trượt nhẹ vào khi đổi bước hoặc tab. Đặt `key` theo bước để chạy lại. */
export function FadeIn({
  children,
  from = 'right',
}: {
  children: ReactNode;
  from?: 'left' | 'right';
}) {
  const reduce = useReduceMotion();
  const shown = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(shown, {
      toValue: 1,
      duration: duration.base,
      easing: easeOut,
      useNativeDriver: true,
    }).start();
  }, [shown]);
  const translateX = shown.interpolate({
    inputRange: [0, 1],
    outputRange: [from === 'right' ? space.lg : -space.lg, 0],
  });
  return (
    <Animated.View
      style={[styles.box, { opacity: shown }, reduce ? null : { transform: [{ translateX }] }]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({ box: { gap: space.lg } });
