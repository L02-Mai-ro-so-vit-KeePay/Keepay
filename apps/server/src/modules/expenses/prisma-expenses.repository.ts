import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { CreateExpenseInput } from '@keepay/shared';
import { lockOpenGroup } from '../../prisma/lock-group';
import { PrismaService } from '../../prisma/prisma.service';
import type { PageCursor } from '../../common/paging/cursor';
import { ExpensesRepository } from './expenses.repository';
import type { ExpenseRecord, ExpenseSettlementRecord } from './expenses.types';

const include = {
  splits: { select: { userId: true, amount: true } },
  settlements: {
    select: {
      id: true,
      fromUserId: true,
      toUserId: true,
      amount: true,
      status: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' as const },
  },
};

@Injectable()
export class PrismaExpensesRepository extends ExpensesRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }
  /** Expense và splits được tạo trong cùng một transaction (nested write). */
  async create(
    groupId: string,
    data: CreateExpenseInput,
    assertAllowed: (memberIds: string[]) => void,
  ): Promise<ExpenseRecord> {
    const e = await this.prisma.$transaction(async (tx) => {
      assertAllowed(await lockOpenGroup(tx, groupId));
      return tx.expense.create({
        data: {
          groupId,
          paidById: data.paidById,
          description: data.description,
          amount: data.amount,
          billImageUrl: data.billImageUrl ?? null,
          splits: { create: data.splits.map((s) => ({ userId: s.userId, amount: s.amount })) },
        },
        include,
      });
    });
    return this.map(e);
  }
  update(
    groupId: string,
    id: string,
    data: CreateExpenseInput,
    assertAllowed: (current: ExpenseRecord, memberIds: string[]) => void,
  ): Promise<ExpenseRecord | null> {
    return this.withLocked(groupId, id, async (tx, current, memberIds) => {
      assertAllowed(current, memberIds);
      const e = await tx.expense.update({
        where: { id },
        data: {
          paidById: data.paidById,
          description: data.description,
          amount: data.amount,
          billImageUrl: data.billImageUrl ?? null,
          splits: {
            deleteMany: {},
            create: data.splits.map((s) => ({ userId: s.userId, amount: s.amount })),
          },
        },
        include,
      });
      return this.map(e);
    });
  }
  remove(
    groupId: string,
    id: string,
    assertAllowed: (current: ExpenseRecord, memberIds: string[]) => void,
  ): Promise<ExpenseRecord | null> {
    return this.withLocked(groupId, id, async (tx, current, memberIds) => {
      assertAllowed(current, memberIds);
      await tx.expense.delete({ where: { id } });
      return current;
    });
  }
  /** Khoá dòng nhóm như khi tạo lần trả, nên hai việc này không chen vào nhau. */
  private withLocked(
    groupId: string,
    id: string,
    run: (
      tx: Prisma.TransactionClient,
      current: ExpenseRecord,
      memberIds: string[],
    ) => Promise<ExpenseRecord>,
  ): Promise<ExpenseRecord | null> {
    return this.prisma.$transaction(async (tx) => {
      const memberIds = await lockOpenGroup(tx, groupId);
      const e = await tx.expense.findFirst({ where: { id, groupId }, include });
      return e ? run(tx, this.map(e), memberIds) : null;
    });
  }
  async listByGroup(groupId: string): Promise<ExpenseRecord[]> {
    const list = await this.prisma.expense.findMany({
      where: { groupId },
      include,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return list.map((e) => this.map(e));
  }
  async pageByGroup(
    groupId: string,
    before: PageCursor | null,
    take: number,
  ): Promise<ExpenseRecord[]> {
    const list = await this.prisma.expense.findMany({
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
      include,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take,
    });
    return list.map((e) => this.map(e));
  }
  async listByGroups(groupIds: string[]): Promise<ExpenseRecord[]> {
    if (groupIds.length === 0) return [];
    const list = await this.prisma.expense.findMany({
      where: { groupId: { in: groupIds } },
      include,
    });
    return list.map((e) => this.map(e));
  }
  async findById(id: string): Promise<ExpenseRecord | null> {
    const e = await this.prisma.expense.findUnique({ where: { id }, include });
    return e ? this.map(e) : null;
  }
  private map(e: {
    id: string;
    groupId: string;
    paidById: string;
    description: string;
    amount: number;
    billImageUrl: string | null;
    createdAt: Date;
    splits: { userId: string; amount: number }[];
    settlements: ExpenseSettlementRecord[];
  }): ExpenseRecord {
    return {
      id: e.id,
      groupId: e.groupId,
      paidById: e.paidById,
      description: e.description,
      amount: e.amount,
      billImageUrl: e.billImageUrl,
      createdAt: e.createdAt,
      splits: e.splits.map((s) => ({ userId: s.userId, amount: s.amount })),
      settlements: e.settlements,
    };
  }
}
