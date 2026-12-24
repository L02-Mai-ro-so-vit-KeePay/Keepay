import { Module } from '@nestjs/common';
import { SecurityModule } from '../../common/security/security.module';
import { BalancesModule } from '../balances/balances.module';
import { GroupsModule } from '../groups/groups.module';
import { UsersModule } from '../users/users.module';
import { DebtLinksController, DebtPageController } from './debt-links.controller';
import { DebtLinksRepository } from './debt-links.repository';
import { DebtLinksService } from './debt-links.service';
import { PrismaDebtLinksRepository } from './prisma-debt-links.repository';

@Module({
  imports: [SecurityModule, GroupsModule, BalancesModule, UsersModule],
  controllers: [DebtLinksController, DebtPageController],
  providers: [
    DebtLinksService,
    { provide: DebtLinksRepository, useClass: PrismaDebtLinksRepository },
  ],
})
export class DebtLinksModule {}
