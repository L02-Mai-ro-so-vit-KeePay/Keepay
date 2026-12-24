import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from '@keepay/shared';
import type { Session, User } from '../entities/Session';

export interface AuthRepository {
  login(input: LoginInput): Promise<Session>;
  register(input: RegisterInput): Promise<Session>;
  /** Gửi mã qua email khôi phục; không cho biết số này có tài khoản hay không. */
  forgotPassword(phone: string): Promise<void>;
  resetPassword(input: ResetPasswordInput): Promise<Session>;
  /** Phiên cũ hết hiệu lực nên máy chủ trả về phiên mới. */
  changePassword(input: ChangePasswordInput): Promise<Session>;
  /** null = máy chủ từ chối phiên này. Lỗi khác (mất mạng, máy chủ hỏng) thì ném ra. */
  me(): Promise<User | null>;
}
export interface SessionStore {
  save(accessToken: string): Promise<void>;
  hasSession(): Promise<boolean>;
  clear(): Promise<void>;
}
