import { Module } from '@nestjs/common';
import { SecurityModule } from '../../common/security/security.module';
import { BalancesModule } from '../balances/balances.module';
import { ExpensesModule } from '../expenses/expenses.module';
import { GroupsModule } from '../groups/groups.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { PrismaRemindersRepository } from './prisma-reminders.repository';
import { RemindersController } from './reminders.controller';
import { RemindersRepository } from './reminders.repository';
import { RemindersService } from './reminders.service';

@Module({
  imports: [SecurityModule, GroupsModule, BalancesModule, ExpensesModule, NotificationsModule],
  controllers: [RemindersController],
  providers: [
    RemindersService,
    { provide: RemindersRepository, useClass: PrismaRemindersRepository },
  ],
  exports: [RemindersService],
})
export class RemindersModule {}
