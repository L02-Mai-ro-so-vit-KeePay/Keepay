import type { MetricsSink } from './metrics';

/** Firebase chỉ được cấu hình cho Android; bản đó nằm ở `firebaseSink.android.ts`. */
export async function loadFirebaseSink(): Promise<MetricsSink | null> {
  return null;
}
