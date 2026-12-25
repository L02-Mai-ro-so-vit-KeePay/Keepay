import { useMemo, useRef } from 'react';
import {
  Keyboard,
  TextInput,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
} from 'react-native';
import { revealDelta } from '../motion/revealInput';

/** Gắn vào ScrollView: khi bàn phím mở hoặc chuyển ô, tự cuộn để thấy trọn ô đang nhập. */
export function useRevealInput() {
  const ref = useRef<ScrollView>(null);
  return useMemo(() => {
    let offset = 0;
    // Bảng và màn phía sau cùng nhận bàn phím, chỉ khung chứa ô đang nhập mới được cuộn.
    let typing = false;
    const reveal = () => {
      const input = TextInput.State.currentlyFocusedInput();
      const view = ref.current?.getNativeScrollRef();
      if (!typing || !Keyboard.isVisible() || !input || !view) return;
      view.measureInWindow((_x, top, _w, height) =>
        input.measureInWindow((_ix, inputTop, _iw, inputHeight) => {
          const delta = revealDelta(
            { top: inputTop, bottom: inputTop + inputHeight },
            { top, bottom: top + height },
          );
          if (delta) ref.current?.scrollTo({ y: Math.max(0, offset + delta) });
        }),
      );
    };
    return {
      ref,
      scrollEventThrottle: 16,
      onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        offset = e.nativeEvent.contentOffset.y;
      },
      onFocus: () => {
        typing = true;
        // Android tự cuộn một nhịp khi ô được chọn; đo sau nhịp đó.
        setTimeout(reveal, 100);
      },
      onBlur: () => {
        typing = false;
      },
      onLayout: () => setTimeout(reveal, 50),
      // Dòng báo lỗi hiện thêm dưới ô nhập cũng phải thấy được.
      onContentSizeChange: () => setTimeout(reveal, 50),
    };
  }, []);
}
