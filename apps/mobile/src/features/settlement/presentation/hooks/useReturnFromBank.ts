import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';

/** Gọi `onReturn` khi người dùng quay lại KeePay sau lần gọi `leave()` gần nhất. */
export function useReturnFromBank(onReturn: () => void) {
  const step = useRef<'idle' | 'leaving' | 'away'>('idle');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' && step.current === 'leaving') step.current = 'away';
      if (state === 'active' && step.current === 'away') {
        step.current = 'idle';
        onReturn();
      }
    });
    return () => sub.remove();
  }, [onReturn]);

  return useCallback(() => {
    step.current = 'leaving';
  }, []);
}
