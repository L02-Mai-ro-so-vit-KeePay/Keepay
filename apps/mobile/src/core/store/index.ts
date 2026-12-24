import { configureStore } from '@reduxjs/toolkit';
import { showToast } from '@/shared/components/Toast';
import { setSessionExpiredHandler } from '../api/httpClient';
import authReducer, { sessionExpired } from '@/features/auth/store/authSlice';
import { container } from '../di/container';

export const store = configureStore({
  reducer: { auth: authReducer },
  // DI: mọi thunk nhận `container` qua `extra` -> slice không import data layer, dễ mock khi test.
  middleware: (getDefault) => getDefault({ thunk: { extraArgument: container } }),
});

setSessionExpiredHandler(() => {
  store.dispatch(sessionExpired());
  showToast('Phiên đăng nhập đã hết, bạn đăng nhập lại nhé', 'error');
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
