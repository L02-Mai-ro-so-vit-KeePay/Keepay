import { Feather } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { duration, easeOut, useReduceMotion } from '../motion/motion';
import { colors, radius } from '../theme';

/** Dấu tích lớn trên nền xanh khi xong một việc tiền bạc (thiết kế 17, 46). */
export function SuccessMark() {
  const reduce = useReduceMotion();
  const shown = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(shown, {
      toValue: 1,
      duration: duration.slow,
      easing: easeOut,
      useNativeDriver: true,
    }).start();
  }, [shown]);
  const scale = shown.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });
  return (
    <Animated.View
      style={[styles.mark, { opacity: shown }, reduce ? null : { transform: [{ scale }] }]}
    >
      <Feather name="check" size={36} color={colors.ink} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  mark: {
    width: 76,
    height: 76,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
