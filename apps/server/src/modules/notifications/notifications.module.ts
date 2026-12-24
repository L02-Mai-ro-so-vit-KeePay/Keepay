import { Module } from '@nestjs/common';
import { SecurityModule } from '../../common/security/security.module';
import { UsersModule } from '../users/users.module';
import { ExpoPushSender } from './expo-push-sender';
import { NotificationsController } from './notifications.controller';
import { NotificationsRepository } from './notifications.repository';
import { NotificationsService } from './notifications.service';
import { PrismaNotificationsRepository } from './prisma-notifications.repository';
import { PrismaPushTokensRepository } from './prisma-push-tokens.repository';
import { PushSender } from './push-sender';
import { PushTokensController } from './push-tokens.controller';
import { PushTokensRepository } from './push-tokens.repository';

@Module({
  imports: [SecurityModule, UsersModule],
  controllers: [NotificationsController, PushTokensController],
  providers: [
    NotificationsService,
    { provide: NotificationsRepository, useClass: PrismaNotificationsRepository },
    { provide: PushTokensRepository, useClass: PrismaPushTokensRepository },
    { provide: PushSender, useClass: ExpoPushSender },
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
