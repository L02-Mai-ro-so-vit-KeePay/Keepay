import type { BankAccountInput, ChangeEmailInput } from '@keepay/shared';
import type { Profile } from '../entities/Profile';

export interface ProfileRepository {
  get(): Promise<Profile>;
  saveBankAccount(input: BankAccountInput): Promise<void>;
  updateSettings(input: { notificationsEnabled: boolean }): Promise<Profile>;
  rename(displayName: string): Promise<Profile>;
  setAvatar(localUri: string): Promise<Profile>;
  /** Mã hình trong bộ avatar có sẵn. */
  setAvatarPreset(preset: string): Promise<Profile>;
  removeAvatar(): Promise<Profile>;
  /** Gửi mã xác nhận tới email mới. */
  startEmailChange(input: ChangeEmailInput): Promise<void>;
  confirmEmail(code: string): Promise<Profile>;
  deleteAccount(password: string): Promise<void>;
  registerPushToken(token: string): Promise<void>;
  removePushToken(token: string): Promise<void>;
}
