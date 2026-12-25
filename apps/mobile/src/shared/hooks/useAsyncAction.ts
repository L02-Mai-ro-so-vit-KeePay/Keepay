import { useCallback, useState } from 'react';
import { isUnexpected, toErrorMessage } from '@/core/error/errorMessage';
import { reportError } from '@/core/metrics/metrics';
import { showToast } from '../components/Toast';

/**
 * Bọc một thao tác async: quản lý loading/error, trả undefined nếu lỗi. `toast` bật cho nút nằm xa chỗ
 * hiện lỗi, vì băng lỗi ở đầu trang có thể đã cuộn khuất.
 */
export function useAsyncAction({ toast = false } = {}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async <T>(fn: () => Promise<T>): Promise<T | undefined> => {
      setLoading(true);
      try {
        const result = await fn();
        setError(null);
        return result;
      } catch (e) {
        if (isUnexpected(e)) reportError(e);
        const message = toErrorMessage(e);
        setError(message);
        if (toast) showToast(message, 'error');
        return undefined;
      } finally {
        setLoading(false);
      }
    },
    [toast],
  );

  return { loading, error, run };
}
