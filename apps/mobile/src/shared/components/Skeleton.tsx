import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, type DimensionValue } from 'react-native';
import { SLOW_MESSAGE, useSlow } from '../hooks/useSlow';
import { colors, radius, space, themed } from '../theme';
import { TamLoading } from './TamLoading';

interface Props {
  height?: number;
  width?: DimensionValue;
  /** Nằm trên nền xanh của đầu trang. */
  onBrand?: boolean;
}

/** Khối giữ chỗ khi đang tải; nhấp nháy nhẹ để báo đang chờ. */
export function Skeleton({ height = 72, width, onBrand }: Props) {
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
  return (
    <Animated.View
      accessibilityLabel="Đang tải"
      style={[
        styles.block,
        { height, width, opacity },
        onBrand && {
          backgroundColor: colors.onBrandSoft,
          opacity: Animated.multiply(opacity, 0.4),
        },
        height < 40 && styles.line,
      ]}
    />
  );
}

/** Vài khối skeleton xếp dọc cho danh sách. */
export function SkeletonList({ count = 3 }: { count?: number }) {
  const slow = useSlow();
  return (
    <View style={styles.list} accessibilityLabel="Đang tải">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} />
      ))}
      {slow ? <TamLoading size={96} label={SLOW_MESSAGE} /> : null}
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    block: { borderRadius: radius.lg, backgroundColor: colors.subtle },
    line: { borderRadius: radius.sm },
    list: { gap: space.md },
  }),
);
