import { Logger } from '@nestjs/common';
import { ExpoPushSender } from './expo-push-sender';

const message = (to: string) => ({ to, title: 'KeePay', body: 'Có khoản chi mới' });

describe('ExpoPushSender', () => {
  const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  const fetchMock = jest.spyOn(globalThis, 'fetch');
  const reply = (data: unknown) =>
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ data }), { status: 200 }));

  beforeEach(() => {
    warn.mockClear();
    fetchMock.mockReset();
  });
  afterAll(() => jest.restoreAllMocks());

  it('trả về token của thiết bị đã gỡ app và không ghi cảnh báo', async () => {
    reply([{ status: 'ok' }, { status: 'error', details: { error: 'DeviceNotRegistered' } }]);
    const result = await new ExpoPushSender().send([message('token-a'), message('token-b')]);
    expect(result.invalidTokens).toEqual(['token-b']);
    expect(warn).not.toHaveBeenCalled();
  });

  it('ghi mã lỗi khi Expo từ chối tin, không ghi token', async () => {
    reply([{ status: 'error', details: { error: 'InvalidCredentials' } }]);
    const result = await new ExpoPushSender().send([message('token-a')]);
    expect(result.invalidTokens).toEqual([]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain('InvalidCredentials');
    expect(warn.mock.calls[0]![0]).not.toContain('token-a');
  });

  it('không ném lỗi khi mất mạng', async () => {
    fetchMock.mockRejectedValueOnce(new Error('network'));
    await expect(new ExpoPushSender().send([message('token-a')])).resolves.toEqual({
      invalidTokens: [],
    });
  });
});
