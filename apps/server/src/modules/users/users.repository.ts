import type { BankAccountInput } from '@keepay/shared';
import type { BankAccountRecord, NewUser, ProfileChanges, UserRecord } from './users.types';

/** Abstract class dùng làm DI token: service chỉ biết interface, không biết Prisma. */
export abstract class UsersRepository {
  abstract create(data: NewUser): Promise<UserRecord>;
  abstract findByPhone(phone: string): Promise<UserRecord | null>;
  abstract findByGoogleId(googleId: string): Promise<UserRecord | null>;
  abstract linkGoogle(userId: string, googleId: string): Promise<void>;
  /** Chỉ tìm ra email đã xác nhận. */
  abstract findByEmail(email: string): Promise<UserRecord | null>;
  abstract findByInviteCode(code: string): Promise<UserRecord | null>;
  abstract findById(id: string): Promise<UserRecord | null>;
  abstract findManyByIds(ids: string[]): Promise<UserRecord[]>;
  abstract upsertBankAccount(userId: string, data: BankAccountInput): Promise<BankAccountRecord>;
  abstract findBankAccount(userId: string): Promise<BankAccountRecord | null>;
  abstract updateSettings(userId: string, data: { notificationsEnabled: boolean }): Promise<void>;
  abstract update(userId: string, data: ProfileChanges): Promise<void>;
  /** Trả về false khi email đã thuộc về tài khoản khác. */
  abstract setEmail(userId: string, email: string): Promise<boolean>;
  /** Đổi mật khẩu và vô hiệu mọi phiên đăng nhập cũ. */
  abstract setPassword(userId: string, passwordHash: string): Promise<UserRecord>;
  /** Xoá thông tin cá nhân, bạn bè, tài khoản ngân hàng, push token và mọi phiên đăng nhập. */
  abstract anonymize(userId: string): Promise<void>;
}
