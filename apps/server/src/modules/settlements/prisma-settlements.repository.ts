import { Injectable } from '@nestjs/common';
import type { SettlementStatus } from '@keepay/shared';
import { PrismaService } from '../../prisma/prisma.service';
import type { PageCursor } from '../expenses/expenses.repository';
import { SettlementsRepository } from './settlements.repository';
import type { GroupLedger, NewSettlement, SettlementRecord } from './settlements.types';

@Injectable()
export class PrismaSettlementsRepository extends SettlementsRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }
  create(
    groupId: string,
    data: NewSettlement,
    assertAllowed: (ledger: GroupLedger) => void,
  ): Promise<SettlementRecord> {
    return this.prisma.$transaction(async (tx) => {
      // Khoá dòng nhóm: lần báo chuyển thứ hai phải chờ và sẽ thấy lần thứ nhất.
      await tx.$queryRaw`SELECT id FROM "Group" WHERE id = ${groupId} FOR UPDATE`;
      const expenses = await tx.expense.findMany({
        where: { groupId },
        select: {
          id: true,
          paidById: true,
          amount: true,
          splits: { select: { userId: true, amount: true } },
        },
      });
      const settlements = await tx.settlement.findMany({ where: { groupId } });
      assertAllowed({ expenses, settlements });
      return tx.settlement.create({ data: { groupId, ...data } });
    });
  }
  findById(id: string): Promise<SettlementRecord | null> {
    return this.prisma.settlement.findUnique({ where: { id } });
  }
  listByGroup(groupId: string): Promise<SettlementRecord[]> {
    return this.prisma.settlement.findMany({
      where: { groupId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  }
  pageByGroup(
    groupId: string,
    before: PageCursor | null,
    take: number,
  ): Promise<SettlementRecord[]> {
    return this.prisma.settlement.findMany({
      where: {
        groupId,
        ...(before
          ? {
              OR: [
                { createdAt: { lt: before.createdAt } },
                { createdAt: before.createdAt, id: { lt: before.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take,
    });
  }
  listByGroups(groupIds: string[]): Promise<SettlementRecord[]> {
    if (groupIds.length === 0) return Promise.resolve([]);
    return this.prisma.settlement.findMany({ where: { groupId: { in: groupIds } } });
  }
  async respond(
    id: string,
    status: Exclude<SettlementStatus, 'PENDING'>,
    at: Date,
  ): Promise<SettlementRecord | null> {
    const { count } = await this.prisma.settlement.updateMany({
      where: { id, status: 'PENDING' },
      data: { status, respondedAt: at },
    });
    return count === 1 ? this.findById(id) : null;
  }
  async removePending(id: string): Promise<boolean> {
    const { count } = await this.prisma.settlement.deleteMany({ where: { id, status: 'PENDING' } });
    return count === 1;
  }
}
