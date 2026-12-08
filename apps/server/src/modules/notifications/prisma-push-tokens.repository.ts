import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PushTokensRepository } from './push-tokens.repository';

@Injectable()
export class PrismaPushTokensRepository extends PushTokensRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }
  async save(userId: string, token: string) {
    await this.prisma.pushToken.upsert({
      where: { token },
      create: { userId, token },
      update: { userId },
    });
  }
  async remove(userId: string, token: string) {
    await this.prisma.pushToken.deleteMany({ where: { userId, token } });
  }
  listForUsers(userIds: string[]) {
    if (userIds.length === 0) return Promise.resolve([]);
    return this.prisma.pushToken.findMany({
      where: { userId: { in: userIds }, user: { notificationsEnabled: true } },
      select: { userId: true, token: true },
    });
  }
  async deleteTokens(tokens: string[]) {
    if (tokens.length === 0) return;
    await this.prisma.pushToken.deleteMany({ where: { token: { in: tokens } } });
  }
}
