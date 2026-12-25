import type {
  ChangePasswordInput,
  GoogleRegisterInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from '@keepay/shared';
import type { GoogleSignUp, Session, User } from '../entities/Session';

export interface AuthRepository {
  login(input: LoginInput): Promise<Session>;
  register(input: RegisterInput): Promise<Session>;
  /** Chưa có tài khoản thì trả về thông tin để đăng ký tiếp. */
  googleLogin(idToken: string): Promise<Session | GoogleSignUp>;
  googleRegister(input: GoogleRegisterInput): Promise<Session>;
  /** Gửi mã qua email đã xác nhận; không cho biết số này có tài khoản hay không. */
  forgotPassword(phone: string): Promise<void>;
  resetPassword(input: ResetPasswordInput): Promise<Session>;
  /** Phiên cũ hết hiệu lực nên máy chủ trả về phiên mới. */
  changePassword(input: ChangePasswordInput): Promise<Session>;
  /** null = máy chủ từ chối phiên này. Lỗi khác (mất mạng, máy chủ hỏng) thì ném ra. */
  me(): Promise<User | null>;
}
export interface GoogleAccounts {
  /** false = bản app này không đăng nhập bằng Google được. */
  readonly available: boolean;
  /** Mở bảng chọn tài khoản Google; null = người dùng đóng bảng. */
  pickIdToken(): Promise<string | null>;
}
export interface SessionStore {
  save(accessToken: string): Promise<void>;
  hasSession(): Promise<boolean>;
  clear(): Promise<void>;
}
