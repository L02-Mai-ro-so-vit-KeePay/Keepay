import { isAxiosError, type AxiosInstance } from 'axios';
import type {
  ChangePasswordInput,
  GoogleRegisterInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from '@keepay/shared';
import { tokenStorage } from '@/core/storage/tokenStorage';
import { rememberPhotos } from '@/shared/avatar/photos';
import type { GoogleSignUp, Session, User } from '../domain/entities/Session';
import type { AuthRepository, SessionStore } from '../domain/repositories/AuthRepository';

export class AuthRepositoryImpl implements AuthRepository {
  constructor(private readonly http: AxiosInstance) {}
  login(input: LoginInput) {
    return this.http.post<Session>('/auth/login', input).then((r) => r.data);
  }
  register(input: RegisterInput) {
    return this.http.post<Session>('/auth/register', input).then((r) => r.data);
  }
  async googleLogin(idToken: string): Promise<Session | GoogleSignUp> {
    const { data } = await this.http.post<Session | { needsPhone: true; displayName: string }>(
      '/auth/google',
      { idToken },
    );
    return 'needsPhone' in data ? { idToken, displayName: data.displayName } : data;
  }
  googleRegister(input: GoogleRegisterInput) {
    return this.http.post<Session>('/auth/google/register', input).then((r) => r.data);
  }
  async forgotPassword(phone: string) {
    await this.http.post('/auth/forgot-password', { phone });
  }
  resetPassword(input: ResetPasswordInput) {
    return this.http.post<Session>('/auth/reset-password', input).then((r) => r.data);
  }
  changePassword(input: ChangePasswordInput) {
    return this.http.post<Session>('/users/me/password', input).then((r) => r.data);
  }
  async me(): Promise<User | null> {
    try {
      const { data } = await this.http.get<User & { avatarUrl: string | null }>('/users/me');
      rememberPhotos([data]);
      return { id: data.id, displayName: data.displayName };
    } catch (e) {
      const status = isAxiosError(e) ? e.response?.status : undefined;
      if (status === 401 || status === 404) return null;
      throw e;
    }
  }
}

export class SecureSessionStore implements SessionStore {
  save(accessToken: string) {
    return tokenStorage.set(accessToken);
  }
  async hasSession() {
    return (await tokenStorage.get()) !== null;
  }
  clear() {
    return tokenStorage.clear();
  }
}
