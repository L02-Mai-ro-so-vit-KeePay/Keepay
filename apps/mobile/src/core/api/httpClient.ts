import axios from 'axios';
import { API_URL } from '../config/env';
import { tokenStorage } from '../storage/tokenStorage';

export const httpClient = axios.create({ baseURL: API_URL, timeout: 15000 });

httpClient.interceptors.request.use(async (config) => {
  const token = await tokenStorage.get();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

let onSessionExpired: (() => void) | undefined;
let expiredToken: string | undefined;

/** Store đăng ký ở đây để tầng HTTP không phải import store. */
export function setSessionExpiredHandler(handler: () => void): void {
  onSessionExpired = handler;
}

httpClient.interceptors.response.use(undefined, async (error: unknown) => {
  if (axios.isAxiosError(error) && error.response?.status === 401) {
    const token = await tokenStorage.get();
    // So với token đang giữ: nhiều request cùng hỏng chỉ báo một lần, và không xoá phiên vừa đăng nhập lại.
    if (
      token &&
      token !== expiredToken &&
      error.config?.headers.get('Authorization') === `Bearer ${token}`
    ) {
      expiredToken = token;
      await tokenStorage.clear();
      onSessionExpired?.();
    }
  }
  throw error;
});
