import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

/** Theo bàn phím chứ không theo ô đang focus: Android đóng bàn phím bằng nút quay lại thì ô vẫn còn focus. */
export function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const subs = [
      Keyboard.addListener('keyboardDidShow', () => setVisible(true)),
      Keyboard.addListener('keyboardDidHide', () => setVisible(false)),
    ];
    return () => subs.forEach((s) => s.remove());
  }, []);
  return visible;
}
