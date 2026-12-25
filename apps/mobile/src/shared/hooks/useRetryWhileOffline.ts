import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

const RETRY_EVERY = 10_000;

/** Có mạng lại thì tự tải tiếp, người dùng không phải bấm "Thử lại". */
export function useRetryWhileOffline(offline: boolean, retry?: () => unknown): void {
  const latest = useRef(retry);
  useEffect(() => {
    latest.current = retry;
  }, [retry]);

  const active = offline && !!retry;
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') latest.current?.();
    }, RETRY_EVERY);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') latest.current?.();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [active]);
}
