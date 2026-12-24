import { Injectable } from '@nestjs/common';
import type { PageCursor } from '../../common/paging/cursor';
import { PrismaService } from '../../prisma/prisma.service';
import {
  NotificationsRepository,
  type NewNotification,
  type NotificationRecord,
} from './notifications.repository';

@Injectable()
export class PrismaNotificationsRepository extends NotificationsRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }
  async createMany(items: NewNotification[]) {
    await this.prisma.notification.createMany({ data: items });
  }
  async page(userId: string, before: PageCursor | null, take: number) {
    const rows = await this.prisma.notification.findMany({
      where: {
        userId,
        ...(before
          ? {
              OR: [
                { createdAt: { lt: before.createdAt } },
                { createdAt: before.createdAt, id: { lt: before.id } },
              ],
            }
          : {}),
      },
      select: { id: true, title: true, body: true, data: true, readAt: true, createdAt: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take,
    });
    return rows.map((r) => ({ ...r, data: r.data as NotificationRecord['data'] }));
  }
  countUnread(userId: string) {
    return this.prisma.notification.count({ where: { userId, readAt: null } });
  }
  async markRead(userId: string, until: Date) {
    await this.prisma.notification.updateMany({
      where: { userId, readAt: null, createdAt: { lte: until } },
      data: { readAt: new Date() },
    });
  }
}
