import { afterEach, describe, expect, it, vi } from 'vitest';
import { reportError, setMetricsSink, track, tracked, trackScreen } from './metrics';

const fakeSink = () => ({ event: vi.fn(), screen: vi.fn(), error: vi.fn() });
afterEach(() => {
  setMetricsSink(null);
  vi.restoreAllMocks();
});

describe('ghi số liệu', () => {
  it('chưa có sink thì không làm gì và không lỗi', () => {
    expect(() => {
      track('login');
      trackScreen('home');
      reportError(new Error('x'));
    }).not.toThrow();
  });
  it('chuyển sự kiện, màn và lỗi tới sink', () => {
    const sink = fakeSink();
    setMetricsSink(sink);
    track('group_created', { members: 3 });
    trackScreen('home');
    reportError('chuỗi');
    expect(sink.event).toHaveBeenCalledWith('group_created', { members: 3 });
    expect(sink.screen).toHaveBeenCalledWith('home');
    expect(sink.error.mock.calls[0]![0]).toBeInstanceOf(Error);
  });
  it('sink hỏng thì thao tác của người dùng vẫn chạy', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const sink = fakeSink();
    sink.event.mockImplementation(() => {
      throw new Error('hỏng');
    });
    setMetricsSink(sink);
    expect(() => track('login')).not.toThrow();
  });
});

describe('tracked', () => {
  it('chạy xong mới ghi, và trả đúng kết quả', async () => {
    const sink = fakeSink();
    setMetricsSink(sink);
    const useCase = tracked({ execute: async (n: number) => n * 2 }, (n) => [
      'group_created',
      { members: n },
    ]);
    await expect(useCase.execute(4)).resolves.toBe(8);
    expect(sink.event).toHaveBeenCalledWith('group_created', { members: 4 });
  });
  it('use case lỗi thì ném ra như cũ và không ghi', async () => {
    const sink = fakeSink();
    setMetricsSink(sink);
    const useCase = tracked({ execute: () => Promise.reject(new Error('mất mạng')) }, ['login']);
    await expect(useCase.execute()).rejects.toThrow('mất mạng');
    expect(sink.event).not.toHaveBeenCalled();
  });
});
