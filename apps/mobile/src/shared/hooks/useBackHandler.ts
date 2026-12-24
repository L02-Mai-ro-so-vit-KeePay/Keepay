import { useIsFocused } from 'expo-router';
import { useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';

/** Nút quay lại của Android làm giống mũi tên trên màn hình, thay vì đóng cả màn. */
export function useBackHandler(onBack: () => void, enabled = true): void {
  const focused = useIsFocused();
  const latest = useRef(onBack);
  useEffect(() => {
    latest.current = onBack;
  }, [onBack]);
  useEffect(() => {
    if (!enabled || !focused) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      latest.current();
      return true;
    });
    return () => sub.remove();
  }, [enabled, focused]);
}
