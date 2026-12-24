import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { FriendsRepository } from './friends.repository';
import type { FriendRecord } from './friends.types';

@Injectable()
export class PrismaFriendsRepository extends FriendsRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }
  async list(userId: string): Promise<FriendRecord[]> {
    const rows = await this.prisma.friendship.findMany({
      where: { userId },
      select: { friend: { select: { id: true, displayName: true, phone: true, avatarUrl: true } } },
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
  async addPair(userId: string, friendId: string): Promise<void> {
    await this.prisma.friendship.createMany({
      data: [
        { userId, friendId },
        { userId: friendId, friendId: userId },
      ],
      skipDuplicates: true,
    });
  }
}
