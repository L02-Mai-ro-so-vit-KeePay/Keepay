import { Injectable } from '@nestjs/common';
import { lockGroup } from '../../prisma/lock-group';
import { PrismaService } from '../../prisma/prisma.service';
import {
  DebtLinksRepository,
  type DebtLinkKey,
  type DebtLinkRecord,
} from './debt-links.repository';

const select = {
  token: true,
  groupId: true,
  debtorId: true,
  creditorId: true,
  expiresAt: true,
} as const;

@Injectable()
export class PrismaDebtLinksRepository extends DebtLinksRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }
  save(data: DebtLinkRecord, now: Date): Promise<DebtLinkRecord> {
    const { groupId, debtorId, creditorId } = data;
    const where = { groupId_debtorId_creditorId: { groupId, debtorId, creditorId } };
    return this.prisma.$transaction(async (tx) => {
      // Khoá nhóm để bấm gửi hai lần liền nhau vẫn ra cùng một link.
      await lockGroup(tx, groupId);
      const current = await tx.debtLink.findUnique({ where, select });
      const token = current && current.expiresAt > now ? current.token : data.token;
      return tx.debtLink.upsert({
        where,
        create: data,
        update: { token, expiresAt: data.expiresAt },
        select,
      });
    });
  }
  findByToken(token: string): Promise<DebtLinkRecord | null> {
    return this.prisma.debtLink.findUnique({ where: { token }, select });
  }
  listActive(groupId: string, creditorId: string, now: Date): Promise<DebtLinkRecord[]> {
    return this.prisma.debtLink.findMany({
      where: { groupId, creditorId, expiresAt: { gt: now } },
      select,
    });
  }
  async remove(key: DebtLinkKey): Promise<void> {
    await this.prisma.debtLink.deleteMany({ where: key });
  }
}
