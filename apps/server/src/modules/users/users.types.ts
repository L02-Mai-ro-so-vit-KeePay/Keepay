export interface UserRecord {
  id: string;
  phone: string;
  passwordHash: string;
  displayName: string;
  inviteCode: string;
  notificationsEnabled: boolean;
  email: string | null;
  avatarUrl: string | null;
  tokenVersion: number;
  deletedAt: Date | null;
}
export interface BankAccountRecord {
  userId: string;
  bankBin: string;
  accountNumber: string;
  accountHolder: string;
}
/** Thông tin về một người mà người khác được thấy. */
export type PublicUser = Pick<UserRecord, 'id' | 'displayName' | 'avatarUrl'>;
export const toPublicUser = ({ id, displayName, avatarUrl }: UserRecord): PublicUser => ({
  id,
  displayName,
  avatarUrl,
});
export type ProfileChanges = Partial<Pick<UserRecord, 'displayName' | 'email' | 'avatarUrl'>>;
/** Mã mời do DB sinh, cài đặt thông báo có giá trị mặc định. */
export type NewUser = Pick<UserRecord, 'phone' | 'passwordHash' | 'displayName'>;
