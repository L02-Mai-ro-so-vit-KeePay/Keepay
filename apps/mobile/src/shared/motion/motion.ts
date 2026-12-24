import { useRef, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Animated, Easing, LayoutAnimation } from 'react-native';

/** fast: phản hồi chạm · base: đổi trạng thái trong một component · slow: vào/ra màn hình, thanh tiến độ. */
export const duration = { fast: 120, base: 200, slow: 300 } as const;

/** Giảm tốc về cuối: phần tử tới nơi nhẹ nhàng, không nảy. */
export const easeOut = Easing.out(Easing.cubic);

let reduceMotion = false;
const subscribers = new Set<() => void>();
const setReduceMotion = (value: boolean) => {
  reduceMotion = value;
  subscribers.forEach((notify) => notify());
};
void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);

/** Dùng ngoài component (hàm tiện ích); trong component dùng useReduceMotion để tự vẽ lại khi đổi. */
export const isReduceMotion = () => reduceMotion;

/** Người dùng bật "Giảm chuyển động" trong cài đặt máy: bỏ trượt và co giãn, chỉ còn mờ dần. */
export function useReduceMotion(): boolean {
  return useSyncExternalStore((notify) => {
    subscribers.add(notify);
    return () => subscribers.delete(notify);
  }, isReduceMotion);
}

/** Gọi ngay trước setState làm thêm/bớt phần tử để danh sách dồn lại mượt thay vì giật. */
export function animateNextLayout(): void {
  if (reduceMotion) return;
  LayoutAnimation.configureNext(
    LayoutAnimation.create(duration.slow, LayoutAnimation.Types.easeInEaseOut, 'opacity'),
  );
}

/** Thu nhỏ nhẹ khi nhấn. Gắn `scale` vào transform của Animated.View nằm trong Pressable. */
export function usePressScale(to = 0.97) {
  const scale = useRef(new Animated.Value(1)).current;
  const animate = (toValue: number) =>
    Animated.timing(scale, {
      toValue: reduceMotion ? 1 : toValue,
      duration: duration.fast,
      easing: easeOut,
      useNativeDriver: true,
    }).start();
  return { scale, onPressIn: () => animate(to), onPressOut: () => animate(1) };
}
