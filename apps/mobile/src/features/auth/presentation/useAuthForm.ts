import { useCallback, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/core/store/hooks';
import { clearAuthError } from '../store/authSlice';

/** Trạng thái gửi form đăng nhập/đăng ký: lỗi của từng ô, lỗi chung, và xoá lỗi khi gõ lại. */
export function useAuthForm(fields: readonly string[]) {
  const dispatch = useAppDispatch();
  const { status, error, errorField, googleBusy } = useAppSelector((s) => s.auth);
  const clear = useCallback(() => void dispatch(clearAuthError()), [dispatch]);

  // Lỗi nằm trong store dùng chung giữa các màn nên phải xoá khi mở màn mới.
  useEffect(clear, [clear]);

  const known = !!errorField && fields.includes(errorField);
  return {
    submitting: status === 'submitting' && !googleBusy,
    /** Đang chờ Google: khoá nút của form. */
    locked: !!googleBusy,
    formError: known ? null : error,
    errorOf: (field: string) => (known && field === errorField ? error : null),
    /** Bọc hàm đổi giá trị của ô để lỗi cũ mất ngay khi người dùng sửa. */
    edit: (set: (v: string) => void) => (v: string) => {
      if (error) clear();
      set(v);
    },
  };
}
