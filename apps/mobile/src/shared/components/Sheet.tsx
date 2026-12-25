import { Feather } from '@expo/vector-icons';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRevealInput } from '../hooks/useRevealInput';
import { duration, easeOut, useReduceMotion } from '../motion/motion';
import { acquireSheetSlot } from '../motion/sheetQueue';
import { shouldDismiss } from '../motion/sheetGesture';
import { colors, radius, size, space, themed } from '../theme';
import { AppText } from './AppText';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Bảng nhiều bước: có thì hiện mũi tên và nút quay lại của máy lùi một bước thay vì đóng. */
  onBack?: () => void;
  title?: string;
  children: ReactNode;
}

/** Bottom sheet: chạm ra ngoài, vuốt đầu bảng xuống hoặc bấm nút quay lại để đóng. */
export function Sheet({ visible, onClose, onBack, title, children }: Props) {
  const reduce = useReduceMotion();
  const insets = useSafeAreaInsets();
  const reveal = useRevealInput();
  const { height: windowHeight } = useWindowDimensions();
  const [mounted, setMounted] = useState(false);
  const wanted = visible || mounted;
  useEffect(() => (wanted ? acquireSheetSlot(() => setMounted(true)) : undefined), [wanted]);

  // Nơi gọi thường xoá dữ liệu ngay khi đóng; giữ nội dung cũ để bảng không đổi hình lúc đang trượt xuống.
  const [shown, setShown] = useState({ title, children });
  if (visible && (shown.title !== title || shown.children !== children))
    setShown({ title, children });

  /** 0 = nằm dưới màn hình, 1 = mở hết. */
  const progress = useRef(new Animated.Value(0)).current;
  const drag = useRef(new Animated.Value(0)).current;
  const height = useRef(windowHeight);
  const travel = useRef(new Animated.Value(windowHeight)).current;
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!mounted) return;
    if (visible) drag.setValue(0);
    const animation =
      visible && !reduce
        ? Animated.spring(progress, {
            toValue: 1,
            // Tắt dần vừa đủ để không nảy quá mép dưới màn hình.
            damping: 28,
            stiffness: 260,
            mass: 0.9,
            overshootClamping: true,
            useNativeDriver: true,
          })
        : Animated.timing(progress, {
            toValue: visible ? 1 : 0,
            duration: duration.base,
            easing: easeOut,
            useNativeDriver: true,
          });
    animation.start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });
    return () => animation.stop();
  }, [visible, mounted, reduce, progress, drag]);

  const [pan] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 4 && g.dy > Math.abs(g.dx),
      onPanResponderMove: (_, g) => drag.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (shouldDismiss(g.dy, g.vy, height.current)) close.current();
        else Animated.spring(drag, { toValue: 0, bounciness: 0, useNativeDriver: true }).start();
      },
      onPanResponderTerminate: () =>
        Animated.spring(drag, { toValue: 0, bounciness: 0, useNativeDriver: true }).start(),
    }),
  );

  if (!mounted) return null;
  const slide = Animated.multiply(Animated.subtract(1, progress), travel);
  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onBack ?? onClose}
    >
      <KeyboardAvoidingView
        style={styles.root}
        // pointerEvents đổi làm Android ghép lại cây view; nếu cùng lúc rời màn thì app văng.
        collapsable={false}
        behavior="padding"
        pointerEvents={visible ? 'auto' : 'none'}
      >
        <Animated.View style={[styles.scrim, { opacity: progress }]}>
          <Pressable style={styles.fill} accessibilityLabel="Đóng" onPress={onClose} />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          onLayout={(e) => {
            height.current = e.nativeEvent.layout.height;
            travel.setValue(height.current);
          }}
          style={[
            styles.sheet,
            reduce
              ? { opacity: progress }
              : { transform: [{ translateY: Animated.add(slide, drag) }] },
          ]}
        >
          <View style={styles.head} {...pan.panHandlers}>
            <View style={styles.handle} />
            <View style={styles.titleRow}>
              {onBack ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Quay lại"
                  hitSlop={space.md}
                  onPress={onBack}
                >
                  <Feather name="arrow-left" size={24} color={colors.ink} />
                </Pressable>
              ) : null}
              {shown.title ? (
                <AppText variant="h3" style={styles.title}>
                  {shown.title}
                </AppText>
              ) : null}
            </View>
          </View>
          <ScrollView
            {...reveal}
            style={styles.scroll}
            contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.xl }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            alwaysBounceVertical={false}
          >
            {shown.children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    root: { flex: 1, justifyContent: 'flex-end' },
    fill: { flex: 1 },
    scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
    sheet: {
      // Co lại khi bàn phím mở, để phần đầu bảng không bị đẩy khỏi màn hình.
      flexShrink: 1,
      maxHeight: '94%',
      backgroundColor: colors.canvas,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      paddingHorizontal: space.screen,
      gap: space.lg,
    },
    scroll: { flexGrow: 0, flexShrink: 1, marginHorizontal: -space.screen },
    content: { gap: space.lg, paddingHorizontal: space.screen },
    // Vùng vuốt rộng hơn vạch nhỏ để ngón cái dễ kéo.
    head: { minHeight: size.touch, paddingTop: space.md, gap: space.lg },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    title: { flex: 1 },
    handle: {
      alignSelf: 'center',
      width: 40,
      height: 4,
      borderRadius: radius.full,
      backgroundColor: colors.disabled,
    },
  }),
);
