import axios from 'axios';
import { API_URL } from '../config/env';
import { apiRouteOf } from '../metrics/events';
import { track } from '../metrics/metrics';
import { tokenStorage } from '../storage/tokenStorage';

export const httpClient = axios.create({ baseURL: API_URL, timeout: 15000 });

const SLOW_MS = 3000;
const startedAt = new WeakMap<object, number>();

httpClient.interceptors.request.use(async (config) => {
  startedAt.set(config, Date.now());
  const token = await tokenStorage.get();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

httpClient.interceptors.response.use(
  (response) => {
    const duration_ms = Date.now() - (startedAt.get(response.config) ?? Date.now());
    if (duration_ms > SLOW_MS)
      track('api_slow', {
        route: apiRouteOf(response.config.method, response.config.url),
        duration_ms,
      });
    return response;
  },
  (error: unknown) => {
    if (axios.isAxiosError(error))
      track('api_error', {
        route: apiRouteOf(error.config?.method, error.config?.url),
        status: error.response ? String(error.response.status) : 'network',
      });
    throw error;
  },
);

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
