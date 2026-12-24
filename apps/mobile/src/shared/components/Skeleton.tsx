import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../theme';

/** Khối giữ chỗ khi đang tải; nhấp nháy nhẹ để báo đang chờ. */
export function Skeleton({ height = 72 }: { height?: number }) {
  const opacity = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return <Animated.View style={[styles.block, { height, opacity }]} />;
}

/** Vài khối skeleton xếp dọc cho danh sách. */
export function SkeletonList({ count = 3 }: { count?: number }) {
  return (
    <View style={styles.list} accessibilityLabel="Đang tải">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { borderRadius: radius.lg, backgroundColor: colors.subtle },
  list: { gap: space.md },
});
