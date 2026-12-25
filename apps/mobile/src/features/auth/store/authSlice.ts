import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Container } from '@/core/di/container';
import { AppError } from '@/core/error/AppError';
import { toErrorMessage } from '@/core/error/errorMessage';
import { takeRegisteredPushToken } from '@/core/push/push';
import type { GoogleSignUp, User } from '../domain/entities/Session';
import type { GoogleLoginResult } from '../domain/usecases/auth.usecases';

interface Failure {
  message: string;
  field?: string;
}
type ThunkConfig = { extra: Container; rejectValue: Failure };
const failureOf = (e: unknown): Failure => ({
  message: toErrorMessage(e),
  field: e instanceof AppError ? e.field : undefined,
});

export const restoreSession = createAsyncThunk<User | null, void, ThunkConfig>(
  'auth/restore',
  async (_, { extra, rejectWithValue }) => {
    try {
      return await extra.auth.restore.execute();
    } catch (e) {
      return rejectWithValue(failureOf(e));
    }
  },
);
export const login = createAsyncThunk<User, { phone: string; password: string }, ThunkConfig>(
  'auth/login',
  async (args, { extra, rejectWithValue }) => {
    try {
      return await extra.auth.login.execute(args);
    } catch (e) {
      return rejectWithValue(failureOf(e));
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
    return rejectWithValue(failureOf(e));
  }
});
export const googleLogin = createAsyncThunk<GoogleLoginResult, void, ThunkConfig>(
  'auth/googleLogin',
  async (_, { extra, rejectWithValue }) => {
    try {
      return await extra.auth.googleLogin.execute();
    } catch (e) {
      return rejectWithValue(failureOf(e));
    }
  },
);
export const googleRegister = createAsyncThunk<User, GoogleSignUp & { phone: string }, ThunkConfig>(
  'auth/googleRegister',
  async (args, { extra, rejectWithValue }) => {
    try {
      return await extra.auth.googleRegister.execute(args);
    } catch (e) {
      return rejectWithValue(failureOf(e));
    }
  },
);
export const resetPassword = createAsyncThunk<
  User,
  { phone: string; code: string; newPassword: string },
  ThunkConfig
>('auth/resetPassword', async (args, { extra, rejectWithValue }) => {
  try {
    return await extra.auth.resetPassword.execute(args);
  } catch (e) {
    return rejectWithValue(failureOf(e));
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
  /** Ô nhập gây ra lỗi; không có thì là lỗi chung của cả form. */
  errorField?: string;
  /** Đang chờ Google chứ không phải form, để vòng xoay hiện đúng nút. */
  googleBusy?: boolean;
  /** Vừa tạo tài khoản trong lần mở app này và chưa được mời xác nhận email. */
  newAccount?: boolean;
  /** Đã chọn tài khoản Google nhưng chưa có tài khoản KeePay. */
  googleSignUp?: GoogleSignUp;
}
const initialState: AuthState = { user: null, status: 'idle', error: null };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError: (s) => {
      s.error = null;
      s.errorField = undefined;
    },
    /** Server không còn nhận phiên này: về màn đăng nhập. */
    sessionExpired: (s) => {
      s.user = null;
      s.status = 'ready';
    },
    newAccountGreeted: (s) => {
      s.newAccount = false;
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
        s.error = a.payload?.message ?? 'Có lỗi xảy ra';
      })
      .addCase(logout.fulfilled, (s) => {
        s.user = null;
        s.error = null;
      });
    b.addCase(googleLogin.pending, (s) => {
      s.googleBusy = true;
      s.status = 'submitting';
      s.error = null;
      s.errorField = undefined;
    })
      .addCase(googleLogin.fulfilled, (s, a) => {
        s.googleBusy = false;
        s.status = 'ready';
        if (!a.payload) return;
        if ('user' in a.payload) s.user = a.payload.user;
        else s.googleSignUp = a.payload.signUp;
      })
      .addCase(googleLogin.rejected, (s, a) => {
        s.googleBusy = false;
        s.status = 'ready';
        s.error = a.payload?.message ?? 'Có lỗi xảy ra';
      });
    for (const thunk of [login, googleRegister, register, resetPassword]) {
      b.addCase(thunk.pending, (s) => {
        s.status = 'submitting';
        s.error = null;
        s.errorField = undefined;
      })
        .addCase(thunk.fulfilled, (s, a) => {
          s.user = a.payload;
          s.status = 'ready';
          if (thunk === register) s.newAccount = true;
          s.googleSignUp = undefined;
        })
        .addCase(thunk.rejected, (s, a) => {
          s.status = 'ready';
          s.errorField = a.payload?.field;
          s.error = a.payload?.message ?? 'Có lỗi xảy ra';
        });
    }
  },
});
export const { clearAuthError, newAccountGreeted, sessionExpired, userUpdated } = authSlice.actions;
export default authSlice.reducer;
