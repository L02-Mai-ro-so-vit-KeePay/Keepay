import type { LoginInput, RegisterInput } from '@keepay/shared';
import type { Session, User } from '../entities/Session';

export interface AuthRepository {
  login(input: LoginInput): Promise<Session>;
  register(input: RegisterInput): Promise<Session>;
  /** null = máy chủ từ chối phiên này. Lỗi khác (mất mạng, máy chủ hỏng) thì ném ra. */
  me(): Promise<User | null>;
}
export interface SessionStore {
  save(accessToken: string): Promise<void>;
  hasSession(): Promise<boolean>;
  clear(): Promise<void>;
}
