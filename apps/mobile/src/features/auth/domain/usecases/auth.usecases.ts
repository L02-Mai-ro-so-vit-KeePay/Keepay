import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '@keepay/shared';
import { AppError } from '@/core/error/AppError';
import { parseOrThrow } from '@/core/validation/parseOrThrow';
import type { User } from '../entities/Session';
import type { AuthRepository, SessionStore } from '../repositories/AuthRepository';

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
