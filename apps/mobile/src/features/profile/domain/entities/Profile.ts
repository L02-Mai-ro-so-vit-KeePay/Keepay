import type { BankAccountInput } from '@keepay/shared';

export interface Profile {
  id: string;
  phone: string;
  displayName: string;
  avatarUrl: string | null;
  /** Email khôi phục đã xác nhận. */
  email: string | null;
  inviteCode: string;
  notificationsEnabled: boolean;
  bankAccount: BankAccountInput | null;
}
