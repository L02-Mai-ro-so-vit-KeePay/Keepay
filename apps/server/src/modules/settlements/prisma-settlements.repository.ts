import { Injectable } from '@nestjs/common';
import type { SettlementStatus } from '@keepay/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { SettlementsRepository } from './settlements.repository';
import type { NewSettlement, SettlementRecord } from './settlements.types';

@Injectable()
export class PrismaSettlementsRepository extends SettlementsRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }
  create(groupId: string, data: NewSettlement): Promise<SettlementRecord> {
    return this.prisma.settlement.create({ data: { groupId, ...data } });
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
}
