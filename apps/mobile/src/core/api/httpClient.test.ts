import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { beforeEach, expect, it, vi } from 'vitest';
import { tokenStorage } from '../storage/tokenStorage';
import { httpClient, setSessionExpiredHandler } from './httpClient';

vi.mock('../config/env', () => ({ API_URL: 'http://localhost' }));
vi.mock('expo-secure-store', () => ({
  getItemAsync: async () => null,
  setItemAsync: async () => {},
  deleteItemAsync: async () => {},
}));

const expired = vi.fn();
const reply = (status: number) => async (config: InternalAxiosRequestConfig) => {
  throw new AxiosError('lỗi', 'ERR', config, undefined, {
    status,
    data: {},
    statusText: '',
    headers: new AxiosHeaders(),
    config,
  });
};
const get = (status: number) => httpClient.get('/x', { adapter: reply(status) }).catch(() => {});

beforeEach(() => {
  expired.mockClear();
  setSessionExpiredHandler(expired);
});

it('401 khi đang đăng nhập: xoá phiên và chỉ báo một lần', async () => {
  await tokenStorage.set('cu');
  await Promise.all([get(401), get(401)]);
  expect(await tokenStorage.get()).toBeNull();
  expect(expired).toHaveBeenCalledOnce();
});

it('sai mật khẩu lúc chưa đăng nhập, hoặc lỗi khác 401, không phải hết phiên', async () => {
  await tokenStorage.clear();
  await get(401);
  await tokenStorage.set('con-han');
  await get(500);
  expect(await tokenStorage.get()).toBe('con-han');
  expect(expired).not.toHaveBeenCalled();
});
