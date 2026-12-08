import type { BankAccountInput } from '@keepay/shared';
import type { BankAccountRecord, NewUser, UserRecord } from './users.types';

/** Abstract class dùng làm DI token: service chỉ biết interface, không biết Prisma. */
export abstract class UsersRepository {
  abstract create(data: NewUser): Promise<UserRecord>;
  abstract findByPhone(phone: string): Promise<UserRecord | null>;
  abstract findByInviteCode(code: string): Promise<UserRecord | null>;
  abstract findById(id: string): Promise<UserRecord | null>;
  abstract findManyByIds(ids: string[]): Promise<UserRecord[]>;
  abstract upsertBankAccount(userId: string, data: BankAccountInput): Promise<BankAccountRecord>;
  abstract findBankAccount(userId: string): Promise<BankAccountRecord | null>;
  abstract updateSettings(userId: string, data: { notificationsEnabled: boolean }): Promise<void>;
}
