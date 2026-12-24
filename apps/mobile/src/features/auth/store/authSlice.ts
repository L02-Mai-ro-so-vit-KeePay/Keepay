import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Container } from '@/core/di/container';
import { toErrorMessage } from '@/core/error/errorMessage';
import { takeRegisteredPushToken } from '@/core/push/push';
import type { User } from '../domain/entities/Session';

type ThunkConfig = { extra: Container; rejectValue: string };

export const restoreSession = createAsyncThunk<User | null, void, ThunkConfig>(
  'auth/restore',
  async (_, { extra, rejectWithValue }) => {
    try {
      return await extra.auth.restore.execute();
    } catch (e) {
      return rejectWithValue(toErrorMessage(e));
    }
  },
);
export const login = createAsyncThunk<User, { phone: string; password: string }, ThunkConfig>(
  'auth/login',
  async (args, { extra, rejectWithValue }) => {
    try {
      return await extra.auth.login.execute(args);
    } catch (e) {
      return rejectWithValue(toErrorMessage(e));
    }
  },
);
export const register = createAsyncThunk<
  User,
  { phone: string; password: string; displayName: string },
  ThunkConfig
>('auth/register', async (args, { extra, rejectWithValue }) => {
  try {
    return await extra.auth.register.execute(args);
  } catch (e) {
    return rejectWithValue(toErrorMessage(e));
  }
});
export const resetPassword = createAsyncThunk<
  User,
  { phone: string; code: string; newPassword: string },
  ThunkConfig
>('auth/resetPassword', async (args, { extra, rejectWithValue }) => {
  try {
    return await extra.auth.resetPassword.execute(args);
  } catch (e) {
    return rejectWithValue(toErrorMessage(e));
  }
});
export const logout = createAsyncThunk<void, void, ThunkConfig>(
  'auth/logout',
  async (_, { extra }) => {
    // Gỡ token khi còn phiên đăng nhập, để máy này thôi nhận thông báo của tài khoản cũ.
    const token = takeRegisteredPushToken();
    if (token) await extra.profile.pushTokens.removePushToken(token).catch(() => undefined);
    await extra.auth.logout.execute();
  },
);

interface AuthState {
  user: User | null;
  /** 'unreachable': có phiên đăng nhập nhưng chưa hỏi được máy chủ. */
  status: 'idle' | 'restoring' | 'unreachable' | 'ready' | 'submitting';
  error: string | null;
}
const initialState: AuthState = { user: null, status: 'idle', error: null };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError: (s) => {
      s.error = null;
    },
    /** Tên vừa sửa ở màn Tài khoản, để trang chủ hiện ngay. */
    userUpdated: (s, a: PayloadAction<User>) => {
      s.user = a.payload;
    },
  },
  extraReducers: (b) => {
    b.addCase(restoreSession.pending, (s) => {
      s.status = 'restoring';
      s.error = null;
    })
      .addCase(restoreSession.fulfilled, (s, a) => {
        s.user = a.payload;
        s.status = 'ready';
      })
      .addCase(restoreSession.rejected, (s, a) => {
        s.status = 'unreachable';
        s.error = a.payload ?? 'Có lỗi xảy ra';
      })
      .addCase(logout.fulfilled, (s) => {
        s.user = null;
        s.error = null;
      });
    for (const thunk of [login, register, resetPassword]) {
      b.addCase(thunk.pending, (s) => {
        s.status = 'submitting';
        s.error = null;
      })
        .addCase(thunk.fulfilled, (s, a) => {
          s.user = a.payload;
          s.status = 'ready';
        })
        .addCase(thunk.rejected, (s, a) => {
          s.status = 'ready';
          s.error = a.payload ?? 'Có lỗi xảy ra';
        });
    }
  },
});
export const { clearAuthError, userUpdated } = authSlice.actions;
export default authSlice.reducer;
