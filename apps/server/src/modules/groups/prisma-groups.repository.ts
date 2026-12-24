import { Injectable } from '@nestjs/common';
import { lockGroup, lockOpenGroup } from '../../prisma/lock-group';
import { PrismaService } from '../../prisma/prisma.service';
import type { GroupLedger } from '../settlements/settlements.types';
import { readLedger } from '../settlements/read-ledger';
import { GroupsRepository } from './groups.repository';
import type { GroupRecord } from './groups.types';

type GroupWithMembers = {
  id: string;
  name: string;
  createdById: string;
  archivedAt: Date | null;
  members: { userId: string; leftAt: Date | null }[];
};
const toRecord = (g: GroupWithMembers): GroupRecord => ({
  id: g.id,
  name: g.name,
  createdById: g.createdById,
  memberIds: g.members.filter((m) => !m.leftAt).map((m) => m.userId),
  formerMemberIds: g.members.filter((m) => m.leftAt).map((m) => m.userId),
  archivedAt: g.archivedAt,
});

@Injectable()
export class PrismaGroupsRepository extends GroupsRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }
  async create(data: { name: string; createdById: string; memberIds: string[] }) {
    const g = await this.prisma.group.create({
      data: {
        name: data.name,
        createdById: data.createdById,
        members: { create: data.memberIds.map((userId) => ({ userId })) },
      },
      include: { members: true },
    });
    return toRecord(g);
  }
  async findById(id: string) {
    const g = await this.prisma.group.findUnique({ where: { id }, include: { members: true } });
    return g ? toRecord(g) : null;
  }
  async listForUser(userId: string) {
    const groups = await this.prisma.group.findMany({
      where: { members: { some: { userId, leftAt: null } } },
      include: { members: true },
      orderBy: { createdAt: 'desc' },
    });
    return groups.map(toRecord);
  }
  async addMember(groupId: string, userId: string) {
    await this.prisma.$transaction(async (tx) => {
      await lockOpenGroup(tx, groupId);
      await tx.groupMember.upsert({
        where: { groupId_userId: { groupId, userId } },
        create: { groupId, userId },
        update: { leftAt: null },
      });
    });
  }
  async archive(groupId: string, assertAllowed: (ledger: GroupLedger) => void) {
    await this.prisma.$transaction(async (tx) => {
      const memberIds = await lockGroup(tx, groupId);
      assertAllowed(await readLedger(tx, groupId, memberIds));
      await tx.group.updateMany({
        where: { id: groupId, archivedAt: null },
        data: { archivedAt: new Date() },
      });
    });
  }
  async unarchive(groupId: string) {
    await this.prisma.group.update({ where: { id: groupId }, data: { archivedAt: null } });
  }
  async rename(groupId: string, name: string) {
    await this.prisma.group.update({ where: { id: groupId }, data: { name } });
  }
  async leave(groupId: string, userId: string, assertAllowed: (ledger: GroupLedger) => void) {
    await this.prisma.$transaction(async (tx) => {
      const memberIds = await lockGroup(tx, groupId);
      assertAllowed(await readLedger(tx, groupId, memberIds));
      await tx.groupMember.update({
        where: { groupId_userId: { groupId, userId } },
        data: { leftAt: new Date() },
      });
    });
  }
  async leaveAll(userId: string, assertAllowed: (ledger: GroupLedger, groupName: string) => void) {
    await this.prisma.$transaction(async (tx) => {
      // Khoá theo một thứ tự cố định để hai người cùng xoá tài khoản không khoá chéo nhau.
      const groups = await tx.group.findMany({
        where: { members: { some: { userId, leftAt: null } } },
        select: { id: true, name: true },
        orderBy: { id: 'asc' },
      });
      for (const g of groups) {
        const memberIds = await lockGroup(tx, g.id);
        assertAllowed(await readLedger(tx, g.id, memberIds), g.name);
      }
      await tx.groupMember.updateMany({
        where: { userId, groupId: { in: groups.map((g) => g.id) } },
        data: { leftAt: new Date() },
      });
    });
  }
}
