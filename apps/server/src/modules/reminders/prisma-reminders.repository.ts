import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RemindersRepository, type ReminderKey } from './reminders.repository';

@Injectable()
export class PrismaRemindersRepository extends RemindersRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }
  async claim(key: ReminderKey, now: Date, notAfter: Date): Promise<boolean> {
    // Một câu lệnh cho mỗi nhánh nên bấm hai lần liền nhau cũng chỉ một lần thắng.
    const created = await this.prisma.debtReminder.createMany({
      data: { ...key, sentAt: now },
      skipDuplicates: true,
    });
    if (created.count === 1) return true;
    const updated = await this.prisma.debtReminder.updateMany({
      where: { ...key, sentAt: { lte: notAfter } },
      data: { sentAt: now },
    });
    return updated.count === 1;
  }
  listForDebtor(debtorId: string, since: Date) {
    return this.prisma.debtReminder.findMany({
      where: { debtorId, sentAt: { gt: since } },
      select: { groupId: true, creditorId: true, sentAt: true },
    });
  }
}
