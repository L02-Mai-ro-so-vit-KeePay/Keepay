import { isAxiosError, type AxiosInstance } from 'axios';
import type { LoginInput, RegisterInput } from '@keepay/shared';
import { tokenStorage } from '@/core/storage/tokenStorage';
import type { Session, User } from '../domain/entities/Session';
import type { AuthRepository, SessionStore } from '../domain/repositories/AuthRepository';

export class AuthRepositoryImpl implements AuthRepository {
  constructor(private readonly http: AxiosInstance) {}
  login(input: LoginInput) {
    return this.http.post<Session>('/auth/login', input).then((r) => r.data);
  }
  register(input: RegisterInput) {
    return this.http.post<Session>('/auth/register', input).then((r) => r.data);
  }
  async me(): Promise<User | null> {
    try {
      const { data } = await this.http.get<User>('/users/me');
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
