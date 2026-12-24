import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { colors, radius, space, themed } from '../theme';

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

/** Sau chừng này mili giây mà chưa có dữ liệu thì nói rõ là mạng chậm, không phải app treo. */
const SLOW_AFTER = 5000;

/** Vài khối skeleton xếp dọc cho danh sách. */
export function SkeletonList({ count = 3 }: { count?: number }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER);
    return () => clearTimeout(timer);
  }, []);
  return (
    <View style={styles.list} accessibilityLabel="Đang tải">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} />
      ))}
      {slow ? (
        <AppText variant="caption" color={colors.textSecondary} align="center">
          Mạng đang chậm, đợi thêm chút nhé…
        </AppText>
      ) : null}
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    block: { borderRadius: radius.lg, backgroundColor: colors.subtle },
    list: { gap: space.md },
  }),
);
