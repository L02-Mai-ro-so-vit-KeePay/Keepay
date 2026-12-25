import { describe, expect, it, vi } from 'vitest';
import { AppError } from '@/core/error/AppError';
import type { AuthRepository, GoogleAccounts, SessionStore } from '../repositories/AuthRepository';
import {
  ChangePasswordUseCase,
  GoogleLoginUseCase,
  GoogleRegisterUseCase,
  ResetPasswordUseCase,
  LoginUseCase,
  RegisterUseCase,
  RestoreSessionUseCase,
} from './auth.usecases';

const user = { id: 'u1', displayName: 'An' };
function fakes(overrides: Partial<AuthRepository> = {}, hasSession = true) {
  const repo: AuthRepository = {
    login: vi.fn(async () => ({ accessToken: 'tok', user })),
    register: vi.fn(async () => ({ accessToken: 'tok2', user })),
    googleLogin: vi.fn(async () => ({ accessToken: 'tok5', user })),
    googleRegister: vi.fn(async () => ({ accessToken: 'tok6', user })),
    forgotPassword: vi.fn(async () => {}),
    resetPassword: vi.fn(async () => ({ accessToken: 'tok3', user })),
    changePassword: vi.fn(async () => ({ accessToken: 'tok4', user })),
    me: vi.fn(async () => user),
    ...overrides,
  };
  const store: SessionStore = {
    save: vi.fn(async () => {}),
    hasSession: vi.fn(async () => hasSession),
    clear: vi.fn(async () => {}),
  };
  return { repo, store };
}

describe('LoginUseCase', () => {
  it('đăng nhập thành công: lưu token và trả về user', async () => {
    const { repo, store } = fakes();
    await expect(
      new LoginUseCase(repo, store).execute({ phone: '+84 901 234 567', password: 'pw' }),
    ).resolves.toEqual(user);
    expect(repo.login).toHaveBeenCalledWith({ phone: '0901234567', password: 'pw' });
    expect(store.save).toHaveBeenCalledWith('tok');
  });
  it('số điện thoại sai định dạng: AppError, không gọi API, không lưu token', async () => {
    const { repo, store } = fakes();
    await expect(
      new LoginUseCase(repo, store).execute({ phone: '0123', password: 'pw' }),
    ).rejects.toBeInstanceOf(AppError);
    expect(repo.login).not.toHaveBeenCalled();
    expect(store.save).not.toHaveBeenCalled();
  });
});

describe('đăng nhập bằng Google', () => {
  const google = (token: string | null): GoogleAccounts => ({
    available: true,
    pickIdToken: vi.fn(async () => token),
  });

  it('đã có tài khoản thì lưu phiên và vào thẳng', async () => {
    const { repo, store } = fakes();
    await expect(new GoogleLoginUseCase(google('idt'), repo, store).execute()).resolves.toEqual({
      user,
    });
    expect(repo.googleLogin).toHaveBeenCalledWith('idt');
    expect(store.save).toHaveBeenCalledWith('tok5');
  });

  it('người mới thì chưa lưu phiên; đóng bảng Google thì không gọi máy chủ', async () => {
    const signUp = { idToken: 'idt', displayName: 'An' };
    const { repo, store } = fakes({ googleLogin: vi.fn(async () => signUp) });
    await expect(new GoogleLoginUseCase(google('idt'), repo, store).execute()).resolves.toEqual({
      signUp,
    });
    await expect(new GoogleLoginUseCase(google(null), repo, store).execute()).resolves.toBeNull();
    expect(repo.googleLogin).toHaveBeenCalledOnce();
    expect(store.save).not.toHaveBeenCalled();
  });

  it('đăng ký: chuẩn hoá số rồi lưu phiên, số sai thì không gọi máy chủ', async () => {
    const { repo, store } = fakes();
    const create = new GoogleRegisterUseCase(repo, store);
    await expect(
      create.execute({ idToken: 'idt', displayName: 'An', phone: '123' }),
    ).rejects.toBeInstanceOf(AppError);
    expect(repo.googleRegister).not.toHaveBeenCalled();
    await create.execute({ idToken: 'idt', displayName: ' An ', phone: '+84 901 234 567' });
    expect(repo.googleRegister).toHaveBeenCalledWith({
      idToken: 'idt',
      displayName: 'An',
      phone: '0901234567',
    });
    expect(store.save).toHaveBeenCalledWith('tok6');
  });
});

describe('RegisterUseCase', () => {
  it('mật khẩu ngắn bị chặn ở client', async () => {
    const { repo, store } = fakes();
    await expect(
      new RegisterUseCase(repo, store).execute({
        phone: '0901234567',
        password: '123',
        displayName: 'An',
      }),
    ).rejects.toBeInstanceOf(AppError);
    expect(repo.register).not.toHaveBeenCalled();
  });
});

describe('ChangePasswordUseCase', () => {
  const input = { currentPassword: 'cu', newPassword: 'matkhaumoi', repeat: 'matkhaumoi' };
  it('đổi xong thì lưu phiên mới, vì phiên cũ đã bị huỷ', async () => {
    const { repo, store } = fakes();
    await new ChangePasswordUseCase(repo, store).execute(input);
    expect(repo.changePassword).toHaveBeenCalledWith({
      currentPassword: 'cu',
      newPassword: 'matkhaumoi',
    });
    expect(store.save).toHaveBeenCalledWith('tok4');
  });
  it('nhập lại không khớp thì không gọi API', async () => {
    const { repo, store } = fakes();
    await expect(
      new ChangePasswordUseCase(repo, store).execute({ ...input, repeat: 'khac' }),
    ).rejects.toThrow('chưa khớp');
    expect(repo.changePassword).not.toHaveBeenCalled();
  });
});

describe('ResetPasswordUseCase', () => {
  it('chuẩn hoá số, lưu phiên mới; mã thiếu số bị chặn ở client', async () => {
    const { repo, store } = fakes();
    const reset = new ResetPasswordUseCase(repo, store);
    await reset.execute({ phone: '+84 901 234 567', code: ' 012345 ', newPassword: 'matkhaumoi' });
    expect(repo.resetPassword).toHaveBeenCalledWith({
      phone: '0901234567',
      code: '012345',
      newPassword: 'matkhaumoi',
    });
    expect(store.save).toHaveBeenCalledWith('tok3');
    await expect(
      reset.execute({ phone: '0901234567', code: '123', newPassword: 'matkhaumoi' }),
    ).rejects.toThrow('Mã gồm 6 chữ số');
  });
});

describe('RestoreSessionUseCase', () => {
  it('không có token -> null, không gọi API', async () => {
    const { repo, store } = fakes({}, false);
    await expect(new RestoreSessionUseCase(repo, store).execute()).resolves.toBeNull();
    expect(repo.me).not.toHaveBeenCalled();
  });
  it('token hợp lệ -> trả về user', async () => {
    const { repo, store } = fakes();
    await expect(new RestoreSessionUseCase(repo, store).execute()).resolves.toEqual(user);
  });
  it('token bị từ chối -> xoá token và trả null', async () => {
    const { repo, store } = fakes({ me: vi.fn(async () => null) });
    await expect(new RestoreSessionUseCase(repo, store).execute()).resolves.toBeNull();
    expect(store.clear).toHaveBeenCalled();
  });
  it('mất mạng -> báo lỗi nhưng giữ token', async () => {
    const { repo, store } = fakes({
      me: vi.fn(async () => {
        throw new Error('Network Error');
      }),
    });
    await expect(new RestoreSessionUseCase(repo, store).execute()).rejects.toThrow('Network Error');
    expect(store.clear).not.toHaveBeenCalled();
  });
});
