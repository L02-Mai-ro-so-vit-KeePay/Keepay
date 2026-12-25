import { Module } from '@nestjs/common';
import { SecurityModule } from '../../common/security/security.module';
import { ExpensesModule } from '../expenses/expenses.module';
import { GroupsModule } from '../groups/groups.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { RemindersModule } from '../reminders/reminders.module';
import { SettlementsModule } from '../settlements/settlements.module';
import { UsersModule } from '../users/users.module';
import { OverviewController } from './overview.controller';
import { OverviewService } from './overview.service';

/** Các màn hình tổng hợp (trang chủ, lịch sử nhóm) đọc từ nhiều module nghiệp vụ. */
@Module({
  imports: [
    SecurityModule,
    GroupsModule,
    ExpensesModule,
    SettlementsModule,
    UsersModule,
    NotificationsModule,
    RemindersModule,
  ],
  controllers: [OverviewController],
  providers: [OverviewService],
})
export class OverviewModule {}
