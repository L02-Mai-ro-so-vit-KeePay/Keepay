import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { BankAccountInput } from '@keepay/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { UsersRepository } from './users.repository';
import { deletedIdentity } from './deleted-user';
import type { BankAccountRecord, NewUser, ProfileChanges, UserRecord } from './users.types';

@Injectable()
export class PrismaUsersRepository extends UsersRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }
  create(data: NewUser): Promise<UserRecord> {
    return this.prisma.user.create({ data });
  }
  findByPhone(phone: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { phone } });
  }
  findByGoogleId(googleId: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { googleId } });
  }
  async linkGoogle(userId: string, googleId: string): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { googleId } });
  }
  findByEmail(email: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }
  findByInviteCode(inviteCode: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { inviteCode } });
  }
  findById(id: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }
  findManyByIds(ids: string[]): Promise<UserRecord[]> {
    return this.prisma.user.findMany({ where: { id: { in: ids } } });
  }
  upsertBankAccount(userId: string, data: BankAccountInput): Promise<BankAccountRecord> {
    return this.prisma.bankAccount.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
  }
  findBankAccount(userId: string): Promise<BankAccountRecord | null> {
    return this.prisma.bankAccount.findUnique({ where: { userId } });
  }
  async updateSettings(userId: string, data: { notificationsEnabled: boolean }): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data });
  }
  async update(userId: string, data: ProfileChanges): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data });
  }
  async setEmail(userId: string, email: string): Promise<boolean> {
    try {
      await this.prisma.user.update({ where: { id: userId }, data: { email } });
      return true;
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return false;
      throw e;
    }
  }
  setPassword(userId: string, passwordHash: string): Promise<UserRecord> {
    return this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash, tokenVersion: { increment: 1 } },
    });
  }
  async anonymize(userId: string): Promise<void> {
    await this.prisma.$transaction([
      // Chạy đầu tiên để giữ khoá dòng user: lời mời kết bạn gửi cùng lúc phải chờ rồi bị từ chối.
      this.prisma.user.update({
        where: { id: userId },
        data: { ...deletedIdentity(userId), tokenVersion: { increment: 1 } },
      }),
      this.prisma.friendRequest.deleteMany({
        where: { OR: [{ fromUserId: userId }, { toUserId: userId }] },
      }),
      this.prisma.notification.deleteMany({ where: { userId } }),
      this.prisma.debtLink.deleteMany({
        where: { OR: [{ debtorId: userId }, { creditorId: userId }] },
      }),
      this.prisma.friendship.deleteMany({ where: { OR: [{ userId }, { friendId: userId }] } }),
      this.prisma.bankAccount.deleteMany({ where: { userId } }),
      this.prisma.pushToken.deleteMany({ where: { userId } }),
      this.prisma.emailCode.deleteMany({ where: { userId } }),
    ]);
  }
}
