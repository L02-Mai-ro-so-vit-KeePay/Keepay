import { Injectable, NotFoundException } from '@nestjs/common';
import type { BankAccountInput, UserSettingsInput } from '@keepay/shared';
import { UsersRepository } from './users.repository';

@Injectable()
export class UsersService {
  constructor(private readonly users: UsersRepository) {}

  async getProfile(userId: string) {
    const user = await this.users.findById(userId);
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');
    const bankAccount = await this.users.findBankAccount(userId);
    return {
      id: user.id,
      phone: user.phone,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      email: user.email,
      inviteCode: user.inviteCode,
      notificationsEnabled: user.notificationsEnabled,
      bankAccount,
    };
  }

  async updateSettings(userId: string, data: UserSettingsInput) {
    await this.users.updateSettings(userId, data);
    return this.getProfile(userId);
  }

  setBankAccount(userId: string, data: BankAccountInput) {
    return this.users.upsertBankAccount(userId, data);
  }

  findBankAccount(userId: string) {
    return this.users.findBankAccount(userId);
  }

  /** Số đã được chuẩn hoá bởi phoneSchema ở tầng controller. */
  findByPhone(phone: string) {
    return this.users.findByPhone(phone);
  }

  findByEmail(email: string) {
    return this.users.findByEmail(email);
  }

  findByInviteCode(code: string) {
    return this.users.findByInviteCode(code);
  }

  findManyByIds(ids: string[]) {
    return this.users.findManyByIds(ids);
  }
}
