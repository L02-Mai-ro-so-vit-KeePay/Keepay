import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useReduceMotion } from '../motion/motion';
import { colors, radius, space, themed } from '../theme';
import { AppText } from './AppText';
import { Tam } from './Tam';

const TURN_MS = 1600;
const COIN = 24;
/** Quỹ đạo rộng hơn Tám để đồng xu không che mặt. */
const ORBIT = 1.5;

interface Props {
  label: string;
  size?: number;
}

/** Chờ lâu cả màn hình: hai đồng xu bay quanh Tám. Nút và danh sách vẫn dùng vòng xoay và skeleton. */
export function TamLoading({ label, size = 130 }: Props) {
  const reduce = useReduceMotion();
  const turn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) return;
    const loop = Animated.loop(
      Animated.timing(turn, {
        toValue: 1,
        duration: TURN_MS,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [turn, reduce]);
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const upright = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-360deg'] });
  const coin = (
    <Animated.View style={[styles.coin, { transform: [{ rotate: upright }] }]}>
      <AppText variant="captionStrong" color={colors.onAccent} maxFontSizeMultiplier={1}>
        đ
      </AppText>
    </Animated.View>
  );
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      style={styles.box}
    >
      <View style={[styles.stage, { width: size * ORBIT, height: size * ORBIT }]}>
        <Animated.View style={[styles.orbit, { transform: [{ rotate }] }]}>
          {coin}
          {coin}
        </Animated.View>
        <Tam mood="idle" size={size} />
      </View>
      <AppText variant="caption" color={colors.textSecondary} align="center">
        {label}
      </AppText>
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    // Rộng hết chỗ vì chữ có thể được đo lúc font chưa tải xong, để vừa khít thì bị cụt.
    box: { alignSelf: 'stretch', gap: space.sm },
    stage: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
    orbit: {
      ...StyleSheet.absoluteFill,
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    coin: {
      width: COIN,
      height: COIN,
      borderRadius: radius.full,
      borderWidth: 2,
      borderColor: colors.action,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
  }),
);
