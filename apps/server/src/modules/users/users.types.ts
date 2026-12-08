export interface UserRecord {
  id: string;
  phone: string;
  passwordHash: string;
  displayName: string;
  inviteCode: string;
  notificationsEnabled: boolean;
}
export interface BankAccountRecord {
  userId: string;
  bankBin: string;
  accountNumber: string;
  accountHolder: string;
}
/** Mã mời do DB sinh, cài đặt thông báo có giá trị mặc định. */
export type NewUser = Pick<UserRecord, 'phone' | 'passwordHash' | 'displayName'>;
