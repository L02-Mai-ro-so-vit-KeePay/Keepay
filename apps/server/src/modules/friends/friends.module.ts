import { Module } from '@nestjs/common';
import { SecurityModule } from '../../common/security/security.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { UsersModule } from '../users/users.module';
import { FriendsController } from './friends.controller';
import { FriendsRepository } from './friends.repository';
import { FriendsService } from './friends.service';
import { PrismaFriendsRepository } from './prisma-friends.repository';

@Module({
  imports: [SecurityModule, UsersModule, NotificationsModule],
  controllers: [FriendsController],
  providers: [FriendsService, { provide: FriendsRepository, useClass: PrismaFriendsRepository }],
  exports: [FriendsService],
})
export class FriendsModule {}
