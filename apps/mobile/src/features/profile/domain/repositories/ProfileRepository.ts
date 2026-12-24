import type { BankAccountInput } from '@keepay/shared';
import type { Profile } from '../entities/Profile';

export interface ProfileRepository {
  get(): Promise<Profile>;
  saveBankAccount(input: BankAccountInput): Promise<void>;
  updateSettings(input: { notificationsEnabled: boolean }): Promise<Profile>;
  registerPushToken(token: string): Promise<void>;
  removePushToken(token: string): Promise<void>;
}
