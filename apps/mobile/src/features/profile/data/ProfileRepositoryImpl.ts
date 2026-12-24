import type { AxiosInstance } from 'axios';
import type { BankAccountInput, ChangeEmailInput } from '@keepay/shared';
import { rememberPhotos } from '@/shared/avatar/photos';
import { IMAGE_UPLOAD, imageForm } from '@/shared/utils/imageForm';
import type { Profile } from '../domain/entities/Profile';
import type { ProfileRepository } from '../domain/repositories/ProfileRepository';

export class ProfileRepositoryImpl implements ProfileRepository {
  constructor(private readonly http: AxiosInstance) {}
  get() {
    return this.http.get<Profile>('/users/me').then((r) => this.withPhoto(r.data));
  }
  async saveBankAccount(input: BankAccountInput) {
    await this.http.put('/users/me/bank-account', input);
  }
  updateSettings(input: { notificationsEnabled: boolean }) {
    return this.http.patch<Profile>('/users/me/settings', input).then((r) => r.data);
  }
  rename(displayName: string) {
    return this.http
      .patch<Profile>('/users/me', { displayName })
      .then((r) => this.withPhoto(r.data));
  }
  setAvatar(localUri: string) {
    return this.http
      .post<Profile>('/users/me/avatar', imageForm(localUri, 'avatar.jpg'), IMAGE_UPLOAD)
      .then((r) => this.withPhoto(r.data));
  }
  setAvatarPreset(preset: string) {
    return this.http
      .put<Profile>('/users/me/avatar/preset', { preset })
      .then((r) => this.withPhoto(r.data));
  }
  removeAvatar() {
    return this.http.delete<Profile>('/users/me/avatar').then((r) => this.withPhoto(r.data));
  }
  async startEmailChange(input: ChangeEmailInput) {
    await this.http.post('/users/me/email', input);
  }
  confirmEmail(code: string) {
    return this.http.post<Profile>('/users/me/email/confirm', { code }).then((r) => r.data);
  }
  async deleteAccount(password: string) {
    await this.http.post('/users/me/delete', { password });
  }
  async registerPushToken(token: string) {
    await this.http.post('/users/me/push-tokens', { token });
  }
  async removePushToken(token: string) {
    await this.http.post('/users/me/push-tokens/remove', { token });
  }
  private withPhoto(profile: Profile): Profile {
    rememberPhotos([profile]);
    return profile;
  }
}
