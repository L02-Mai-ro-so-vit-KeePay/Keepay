import { useEffect, useRef } from 'react';
import { Image } from 'expo-image';
import { Animated } from 'react-native';
import idle from '../../../assets/tam/idle.webp';
import hello from '../../../assets/tam/hello.webp';
import login from '../../../assets/tam/login.webp';
import register from '../../../assets/tam/register.webp';
import shy from '../../../assets/tam/shy.webp';
import split from '../../../assets/tam/split.webp';
import paid from '../../../assets/tam/paid.webp';
import remind from '../../../assets/tam/remind.webp';
import settled from '../../../assets/tam/settled.webp';
import wait from '../../../assets/tam/wait.webp';
import nofriend from '../../../assets/tam/nofriend.webp';
import nogroup from '../../../assets/tam/nogroup.webp';
import noexpense from '../../../assets/tam/noexpense.webp';
import history from '../../../assets/tam/history.webp';
import { duration, easeOut, useReduceMotion } from '../motion/motion';

/**
 * Mỗi ảnh là WebP động lặp 4 giây, xuất từ bản mẫu của Tám. Không dùng file Rive vì gói miễn phí
 * chèn màn đen "RIVE" trước khi Tám hiện ra.
 */
const poses = {
  idle,
  hello,
  login,
  register,
  shy,
  split,
  paid,
  remind,
  settled,
  wait,
  nofriend,
  nogroup,
  noexpense,
  history,
} satisfies Record<string, number>;

export type TamMood = keyof typeof poses;

interface Props {
  mood: TamMood;
  size: number;
  /** Phóng to dần khi xuất hiện, cho màn báo thành công. */
  pop?: boolean;
}

/** Linh vật Tám. Chỉ trang trí nên ẩn khỏi trình đọc màn hình; đứng yên khi bật "Giảm chuyển động". */
export function Tam({ mood, size, pop = false }: Props) {
  const reduce = useReduceMotion();
  const shown = useRef(new Animated.Value(pop ? 0 : 1)).current;
  useEffect(() => {
    if (!pop) return;
    Animated.timing(shown, {
      toValue: 1,
      duration: duration.slow,
      easing: easeOut,
      useNativeDriver: true,
    }).start();
  }, [shown, pop]);
  const scale = shown.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ opacity: shown }, reduce ? null : { transform: [{ scale }] }]}
    >
      <Image
        // expo-image chỉ xét autoplay lúc tải ảnh, nên phải tạo lại ảnh khi cài đặt máy đổi.
        key={reduce ? 'still' : 'moving'}
        source={poses[mood]}
        autoplay={!reduce}
        contentFit="contain"
        transition={150}
        style={{ width: size, height: size }}
      />
    </Animated.View>
  );
}
