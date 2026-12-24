import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { PublicUser } from '../users/users.types';
import { FriendsRepository } from './friends.repository';
import type { FriendRecord, FriendRelation, RequestOutcome } from './friends.types';

const publicFields = { id: true, displayName: true, avatarUrl: true } as const;
/** Điều kiện khớp lời mời giữa hai người theo cả hai chiều. */
const between = (a: string, b: string) => ({
  OR: [
    { fromUserId: a, toUserId: b },
    { fromUserId: b, toUserId: a },
  ],
});

/**
 * Khoá dòng của cả hai người tới hết transaction để hai lời mời ngược chiều hoặc việc xoá tài khoản
 * không chen vào giữa. Khoá theo thứ tự id nên không khoá chéo nhau. Trả về false khi có người đã xoá tài khoản.
 */
async function lockPair(tx: Prisma.TransactionClient, a: string, b: string): Promise<boolean> {
  const rows = await tx.$queryRaw<{ deletedAt: Date | null }[]>`
    SELECT "deletedAt" FROM "User" WHERE id IN (${a}, ${b}) ORDER BY id FOR NO KEY UPDATE`;
  return rows.length === 2 && rows.every((r) => !r.deletedAt);
}

async function befriend(tx: Prisma.TransactionClient, a: string, b: string): Promise<void> {
  await tx.friendRequest.deleteMany({ where: between(a, b) });
  await tx.friendship.createMany({
    data: [
      { userId: a, friendId: b },
      { userId: b, friendId: a },
    ],
    skipDuplicates: true,
  });
}

@Injectable()
export class PrismaFriendsRepository extends FriendsRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }
  async list(userId: string): Promise<FriendRecord[]> {
    const rows = await this.prisma.friendship.findMany({
      where: { userId },
      select: { friend: { select: { ...publicFields, phone: true } } },
      orderBy: { friend: { displayName: 'asc' } },
    });
    return rows.map((r) => r.friend);
  }
  async filterFriendIds(userId: string, candidateIds: string[]): Promise<string[]> {
    if (candidateIds.length === 0) return [];
    const rows = await this.prisma.friendship.findMany({
      where: { userId, friendId: { in: candidateIds } },
      select: { friendId: true },
    });
    return rows.map((r) => r.friendId);
  }
  async relation(userId: string, otherId: string): Promise<FriendRelation> {
    if (userId === otherId) return 'self';
    if ((await this.filterFriendIds(userId, [otherId])).length > 0) return 'friend';
    const request = await this.prisma.friendRequest.findFirst({ where: between(userId, otherId) });
    if (!request) return 'none';
    return request.fromUserId === userId ? 'outgoing' : 'incoming';
  }
  async requests(userId: string): Promise<{ incoming: PublicUser[]; outgoing: PublicUser[] }> {
    const rows = await this.prisma.friendRequest.findMany({
      where: { OR: [{ fromUserId: userId }, { toUserId: userId }] },
      include: { from: { select: publicFields }, to: { select: publicFields } },
      orderBy: { createdAt: 'desc' },
    });
    return {
      incoming: rows.filter((r) => r.toUserId === userId).map((r) => r.from),
      outgoing: rows.filter((r) => r.fromUserId === userId).map((r) => r.to),
    };
  }
  request(fromUserId: string, toUserId: string): Promise<RequestOutcome> {
    return this.prisma.$transaction(async (tx) => {
      if (!(await lockPair(tx, fromUserId, toUserId))) return 'gone';
      const friend = await tx.friendship.findUnique({
        where: { userId_friendId: { userId: fromUserId, friendId: toUserId } },
      });
      if (friend) return 'already-friends';
      const pending = await tx.friendRequest.findFirst({ where: between(fromUserId, toUserId) });
      if (pending?.fromUserId === fromUserId) return 'already-sent';
      if (pending) {
        await befriend(tx, fromUserId, toUserId);
        return 'accepted';
      }
      await tx.friendRequest.create({ data: { fromUserId, toUserId } });
      return 'sent';
    });
  }
  accept(userId: string, fromUserId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      if (!(await lockPair(tx, userId, fromUserId))) return false;
      const pending = await tx.friendRequest.count({ where: { fromUserId, toUserId: userId } });
      if (pending === 0) return false;
      await befriend(tx, userId, fromUserId);
      return true;
    });
  }
  async removeRequest(userId: string, otherId: string): Promise<void> {
    await this.prisma.friendRequest.deleteMany({ where: between(userId, otherId) });
  }
  async unfriend(userId: string, friendId: string): Promise<void> {
    await this.prisma.friendship.deleteMany({
      where: {
        OR: [
          { userId, friendId },
          { userId: friendId, friendId: userId },
        ],
      },
    });
  }
}
