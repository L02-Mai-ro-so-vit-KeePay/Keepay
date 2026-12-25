import type { MetricEvents } from './events';

export interface MetricsSink {
  event(name: string, params: Record<string, string | number>): void;
  screen(name: string): void;
  error(error: Error): void;
}

let sink: MetricsSink | null = null;

/** Chưa đặt sink (web, iOS, Expo Go, bản dev, test) thì mọi lệnh ghi bên dưới không làm gì. */
export function setMetricsSink(next: MetricsSink | null): void {
  sink = next;
}

/** Số liệu là việc phụ: gửi hỏng thì bỏ qua, không được làm hỏng thao tác của người dùng. */
function send(action: (s: MetricsSink) => void): void {
  if (!sink) return;
  try {
    action(sink);
  } catch (e) {
    console.warn('[metrics] Không ghi được số liệu', e instanceof Error ? e.name : e);
  }
}

export type MetricCall = {
  [K in keyof MetricEvents]: MetricEvents[K] extends Record<string, never>
    ? [name: K]
    : [name: K, params: MetricEvents[K]];
}[keyof MetricEvents];

export function track(...[name, params]: MetricCall): void {
  send((s) => s.event(name, { ...params }));
}
export const trackScreen = (name: string) => send((s) => s.screen(name));
export const reportError = (error: unknown) =>
  send((s) => s.error(error instanceof Error ? error : new Error('Lỗi không phải Error')));

/** Bọc use case để ghi một sự kiện mỗi khi nó chạy xong; lỗi thì không ghi và vẫn ném ra như cũ. */
export function tracked<A extends unknown[], R>(
  useCase: { execute(...args: A): Promise<R> },
  event: MetricCall | ((...args: NoInfer<A>) => MetricCall),
): { execute(...args: A): Promise<R> } {
  return {
    async execute(...args) {
      const result = await useCase.execute(...args);
      track(...(typeof event === 'function' ? event(...args) : event));
      return result;
    },
  };
}
