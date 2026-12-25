import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { RateLimitGuard } from './common/guards/rate-limit.guard';
import { PrismaModule } from './prisma/prisma.module';
import { AccountModule } from './modules/account/account.module';
import { AuthModule } from './modules/auth/auth.module';
import { BalancesModule } from './modules/balances/balances.module';
import { BankReturnController } from './modules/bank-return/bank-return.controller';
import { DebtLinksModule } from './modules/debt-links/debt-links.module';
import { ExpensesModule } from './modules/expenses/expenses.module';
import { FriendsModule } from './modules/friends/friends.module';
import { GroupsModule } from './modules/groups/groups.module';
import { HealthController } from './modules/health/health.controller';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { OverviewModule } from './modules/overview/overview.module';
import { RemindersModule } from './modules/reminders/reminders.module';
import { SettlementsModule } from './modules/settlements/settlements.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    // Đủ rộng cho nhiều người dùng chung Wi-Fi; chỉ chặn việc gọi dồn dập.
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 300 }],
      errorMessage: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.',
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    AccountModule,
    FriendsModule,
    GroupsModule,
    ExpensesModule,
    BalancesModule,
    SettlementsModule,
    DebtLinksModule,
    RemindersModule,
    UploadsModule,
    NotificationsModule,
    OverviewModule,
  ],
  controllers: [HealthController, BankReturnController],
  providers: [{ provide: APP_GUARD, useClass: RateLimitGuard }],
})
export class AppModule {}
