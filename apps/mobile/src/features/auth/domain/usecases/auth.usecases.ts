import {
  changePasswordSchema,
  forgotPasswordSchema,
  googleRegisterSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '@keepay/shared';
import { AppError } from '@/core/error/AppError';
import { parseOrThrow } from '@/core/validation/parseOrThrow';
import type { GoogleSignUp, User } from '../entities/Session';
import type { AuthRepository, GoogleAccounts, SessionStore } from '../repositories/AuthRepository';

export class LoginUseCase {
  constructor(
    private readonly repo: AuthRepository,
    private readonly store: SessionStore,
  ) {}
  async execute(raw: { phone: string; password: string }): Promise<User> {
    const input = parseOrThrow(loginSchema, raw);
    const session = await this.repo.login(input);
    await this.store.save(session.accessToken);
    return session.user;
  }
}

export class RegisterUseCase {
  constructor(
    private readonly repo: AuthRepository,
    private readonly store: SessionStore,
  ) {}
  async execute(raw: { phone: string; password: string; displayName: string }): Promise<User> {
    const input = parseOrThrow(registerSchema, { ...raw, displayName: raw.displayName.trim() });
    const session = await this.repo.register(input);
    await this.store.save(session.accessToken);
    return session.user;
  }
}

/** `user`: đã vào; `signUp`: người mới, cần thêm số điện thoại; null: người dùng tự đóng bảng Google. */
export type GoogleLoginResult = { user: User } | { signUp: GoogleSignUp } | null;

export class GoogleLoginUseCase {
  constructor(
    private readonly google: GoogleAccounts,
    private readonly repo: AuthRepository,
    private readonly store: SessionStore,
  ) {}
  get available() {
    return this.google.available;
  }
  async execute(): Promise<GoogleLoginResult> {
    const idToken = await this.google.pickIdToken();
    if (!idToken) return null;
    const result = await this.repo.googleLogin(idToken);
    if (!('accessToken' in result)) return { signUp: result };
    await this.store.save(result.accessToken);
    return { user: result.user };
  }
}

export class GoogleRegisterUseCase {
  constructor(
    private readonly repo: AuthRepository,
    private readonly store: SessionStore,
  ) {}
  async execute(raw: GoogleSignUp & { phone: string }): Promise<User> {
    const session = await this.repo.googleRegister(parseOrThrow(googleRegisterSchema, raw));
    await this.store.save(session.accessToken);
    return session.user;
  }
}

export class ForgotPasswordUseCase {
  constructor(private readonly repo: AuthRepository) {}
  async execute(phone: string): Promise<void> {
    await this.repo.forgotPassword(parseOrThrow(forgotPasswordSchema, { phone }).phone);
  }
}

/** Đặt lại mật khẩu bằng mã trong email rồi đăng nhập luôn. */
export class ResetPasswordUseCase {
  constructor(
    private readonly repo: AuthRepository,
    private readonly store: SessionStore,
  ) {}
  async execute(raw: { phone: string; code: string; newPassword: string }): Promise<User> {
    const session = await this.repo.resetPassword(parseOrThrow(resetPasswordSchema, raw));
    await this.store.save(session.accessToken);
    return session.user;
  }
}

export class ChangePasswordUseCase {
  constructor(
    private readonly repo: AuthRepository,
    private readonly store: SessionStore,
  ) {}
  async execute(raw: {
    currentPassword: string;
    newPassword: string;
    repeat: string;
  }): Promise<User> {
    const input = parseOrThrow(changePasswordSchema, raw);
    if (raw.repeat !== input.newPassword) throw new AppError('Hai lần nhập mật khẩu mới chưa khớp');
    const session = await this.repo.changePassword(input);
    // Phiên cũ đã bị huỷ, không lưu phiên mới thì máy này cũng bị đăng xuất.
    await this.store.save(session.accessToken);
    return session.user;
  }
}

export class LogoutUseCase {
  constructor(private readonly store: SessionStore) {}
  execute(): Promise<void> {
    return this.store.clear();
  }
}

/**
 * Khôi phục phiên khi mở app: token còn hợp lệ -> user; không có hoặc bị từ chối -> null.
 * Mất mạng thì ném lỗi và giữ token, để người dùng không bị đăng xuất oan.
 */
export class RestoreSessionUseCase {
  constructor(
    private readonly repo: AuthRepository,
    private readonly store: SessionStore,
  ) {}
  async execute(): Promise<User | null> {
    if (!(await this.store.hasSession())) return null;
    const user = await this.repo.me();
    if (!user) await this.store.clear();
    return user;
  }
}
