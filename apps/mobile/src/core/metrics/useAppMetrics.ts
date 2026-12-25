import { useSegments } from 'expo-router';
import { useEffect, useRef } from 'react';
import { screenNameOf } from './events';
import { loadFirebaseSink } from './firebaseSink';
import { setMetricsSink, track, trackScreen } from './metrics';

const startedAt = Date.now();
const sinkReady = loadFirebaseSink()
  .then(setMetricsSink)
  .catch((e: unknown) =>
    console.warn('[metrics] Không bật được Firebase', e instanceof Error ? e.name : e),
  );

/** Ghi màn đang xem và thời gian mở app. `settled` sai khi app còn đang chuyển hướng theo phiên đăng nhập. */
export function useAppMetrics(settled: boolean): void {
  const screen = screenNameOf(useSegments());
  const ready = useRef(false);
  useEffect(() => {
    if (!settled) return;
    const duration_ms = Date.now() - startedAt;
    const first = !ready.current;
    ready.current = true;
    void sinkReady.then(() => {
      if (first) track('app_ready', { duration_ms });
      trackScreen(screen);
    });
  }, [settled, screen]);
}
