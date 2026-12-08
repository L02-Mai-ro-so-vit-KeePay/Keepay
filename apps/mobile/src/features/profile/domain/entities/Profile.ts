import type { BankAccountInput } from '@keepay/shared';

export interface Profile {
  id: string;
  phone: string;
  displayName: string;
  inviteCode: string;
  notificationsEnabled: boolean;
  bankAccount: BankAccountInput | null;
}
