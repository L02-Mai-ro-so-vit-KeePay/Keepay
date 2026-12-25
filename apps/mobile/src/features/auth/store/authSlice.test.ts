import { configureStore } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Container } from '@/core/di/container';
import { AppError } from '@/core/error/AppError';
import { takeRegisteredPushToken } from '@/core/push/push';
import authReducer, {
  clearAuthError,
  googleLogin,
  googleRegister,
  login,
  logout,
  newAccountGreeted,
  register,
  resetPassword,
  restoreSession,
  sessionExpired,
  userUpdated,
} from './authSlice';

import type { GoogleLoginResult } from '../domain/usecases/auth.usecases';

// Module thật import expo-notifications, không chạy được trong Node.
vi.mock('@/core/push/push', () => ({ takeRegisteredPushToken: vi.fn(() => null) }));

const user = { id: 'u1', displayName: 'An' };
const credentials = { phone: '0901234567', password: 'matkhau1' };

function setup() {
  const auth = {
    restore: { execute: vi.fn(async (): Promise<typeof user | null> => user) },
    login: { execute: vi.fn(async () => user) },
    register: { execute: vi.fn(async () => user) },
    googleLogin: { execute: vi.fn(async (): Promise<GoogleLoginResult> => ({ user })) },
    googleRegister: { execute: vi.fn(async () => user) },
    resetPassword: { execute: vi.fn(async () => user) },
    logout: { execute: vi.fn(async () => {}) },
  };
  const removePushToken = vi.fn(async () => {});
  const container = { auth, profile: { pushTokens: { removePushToken } } } as unknown as Container;
  const store = configureStore({
    reducer: { auth: authReducer },
    middleware: (getDefault) => getDefault({ thunk: { extraArgument: container } }),
  });
  return { auth, removePushToken, store, state: () => store.getState().auth };
}
type Store = ReturnType<typeof setup>['store'];

beforeEach(() => vi.mocked(takeRegisteredPushToken).mockReturnValue(null));

describe('restoreSession', () => {
  it('còn phiên thì vào thẳng app, hết phiên thì về đăng nhập', async () => {
    const { auth, store, state } = setup();
    const running = store.dispatch(restoreSession());
    expect(state().status).toBe('restoring');
    await running;
    expect(state()).toMatchObject({ user, status: 'ready', error: null });

    auth.restore.execute.mockResolvedValue(null);
    await store.dispatch(restoreSession());
    expect(state()).toEqual({ user: null, status: 'ready', error: null });
  });

  it('không hỏi được máy chủ thì là "unreachable", không phải đã đăng xuất', async () => {
    const { auth, store, state } = setup();
    auth.restore.execute.mockRejectedValue(new AppError('Mất mạng'));
    await store.dispatch(restoreSession());
    expect(state()).toMatchObject({ status: 'unreachable', error: 'Mất mạng' });
  });
});

it('phiên hết hạn thì về trạng thái đã đăng xuất', async () => {
  const { store, state } = setup();
  await store.dispatch(restoreSession());
  store.dispatch(sessionExpired());
  expect(state()).toMatchObject({ user: null, status: 'ready' });
});

it('lỗi nhập liệu giữ lại tên ô sai, sửa lại thì xoá', async () => {
  const { auth, store, state } = setup();
  auth.login.execute.mockRejectedValue(new AppError('Số điện thoại không hợp lệ', 'phone'));
  await store.dispatch(login(credentials));
  expect(state()).toMatchObject({ error: 'Số điện thoại không hợp lệ', errorField: 'phone' });
  store.dispatch(clearAuthError());
  expect(state().errorField).toBeUndefined();
});

describe.each([
  ['login', (s: Store) => s.dispatch(login(credentials))],
  ['register', (s: Store) => s.dispatch(register({ ...credentials, displayName: 'An' }))],
  [
    'resetPassword',
    (s: Store) =>
      s.dispatch(
        resetPassword({ phone: credentials.phone, code: '012345', newPassword: 'matkhaumoi' }),
      ),
  ],
] as const)('%s', (name, run) => {
  it('thành công thì lưu người dùng', async () => {
    const { auth, store, state } = setup();
    const running = run(store);
    expect(state().status).toBe('submitting');
    await running;
    expect(auth[name].execute).toHaveBeenCalledOnce();
    expect(state()).toMatchObject({ user, status: 'ready', error: null });
  });

  it('thất bại thì báo lỗi và cho thử lại, lần sau xoá lỗi cũ', async () => {
    const { auth, store, state } = setup();
    auth[name].execute.mockRejectedValueOnce(new AppError('Sai thông tin'));
    await run(store);
    expect(state()).toEqual({ user: null, status: 'ready', error: 'Sai thông tin' });
    await run(store);
    expect(state().error).toBeNull();
  });
});

describe('logout', () => {
  it('gỡ push token trước khi xoá phiên, vì gỡ cần còn đăng nhập', async () => {
    const { auth, removePushToken, store, state } = setup();
    await store.dispatch(login(credentials));
    vi.mocked(takeRegisteredPushToken).mockReturnValue('token-1');
    await store.dispatch(logout());
    expect(removePushToken).toHaveBeenCalledWith('token-1');
    expect(removePushToken.mock.invocationCallOrder[0]).toBeLessThan(
      auth.logout.execute.mock.invocationCallOrder[0]!,
    );
    expect(state().user).toBeNull();
  });

  it('gỡ push token lỗi thì vẫn đăng xuất được', async () => {
    const { removePushToken, store, state } = setup();
    await store.dispatch(login(credentials));
    vi.mocked(takeRegisteredPushToken).mockReturnValue('token-1');
    removePushToken.mockRejectedValue(new Error('mất mạng'));
    await store.dispatch(logout());
    expect(state().user).toBeNull();
  });

  it('chưa đăng ký push thì không gọi máy chủ', async () => {
    const { removePushToken, store } = setup();
    await store.dispatch(logout());
    expect(removePushToken).not.toHaveBeenCalled();
  });
});

it('sửa tên thì trang chủ thấy ngay; xoá được lỗi đang hiện', async () => {
  const { auth, store, state } = setup();
  store.dispatch(userUpdated({ ...user, displayName: 'An Nguyễn' }));
  expect(state().user?.displayName).toBe('An Nguyễn');
  auth.login.execute.mockRejectedValue(new AppError('Sai mật khẩu'));
  await store.dispatch(login(credentials));
  store.dispatch(clearAuthError());
  expect(state().error).toBeNull();
});

it('chỉ tài khoản vừa đăng ký mới được mời xác nhận email, và chỉ một lần', async () => {
  const { store, state } = setup();
  await store.dispatch(login(credentials));
  expect(state().newAccount).toBeFalsy();
  await store.dispatch(register({ ...credentials, displayName: 'An' }));
  expect(state().newAccount).toBe(true);
  store.dispatch(newAccountGreeted());
  expect(state().newAccount).toBe(false);
});

describe('đăng nhập bằng Google', () => {
  const signUp = { idToken: 'idt', displayName: 'An' };

  it('đã có tài khoản thì vào thẳng; tự đóng bảng Google thì không đổi gì', async () => {
    const { auth, store, state } = setup();
    auth.googleLogin.execute.mockResolvedValueOnce(null);
    await store.dispatch(googleLogin());
    expect(state()).toMatchObject({ user: null, status: 'ready', error: null });
    await store.dispatch(googleLogin());
    expect(state()).toMatchObject({ user, status: 'ready' });
  });

  it('người mới: giữ thông tin Google tới khi thêm xong số điện thoại, không hỏi email nữa', async () => {
    const { auth, store, state } = setup();
    auth.googleLogin.execute.mockResolvedValueOnce({ signUp });
    await store.dispatch(googleLogin());
    expect(state()).toMatchObject({ user: null, googleSignUp: signUp });
    await store.dispatch(googleRegister({ ...signUp, phone: '0901234567' }));
    expect(state().user).toEqual(user);
    expect(state().googleSignUp).toBeUndefined();
    expect(state().newAccount).toBeFalsy();
  });

  it('đang chờ Google thì đánh dấu riêng, xong hoặc lỗi thì gỡ', async () => {
    const { auth, store, state } = setup();
    const waiting = store.dispatch(googleLogin());
    expect(state()).toMatchObject({ status: 'submitting', googleBusy: true });
    await waiting;
    expect(state().googleBusy).toBe(false);
    auth.googleLogin.execute.mockRejectedValueOnce(new AppError('Google lỗi'));
    await store.dispatch(googleLogin());
    expect(state().googleBusy).toBe(false);
  });

  it('lỗi thì báo để thử lại', async () => {
    const { auth, store, state } = setup();
    auth.googleLogin.execute.mockRejectedValueOnce(new AppError('Google lỗi'));
    await store.dispatch(googleLogin());
    expect(state()).toMatchObject({ user: null, status: 'ready', error: 'Google lỗi' });
  });
});
