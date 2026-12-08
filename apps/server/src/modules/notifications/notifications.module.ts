import { Module } from '@nestjs/common';
import { SecurityModule } from '../../common/security/security.module';
import { UsersModule } from '../users/users.module';
import { ExpoPushSender } from './expo-push-sender';
import { NotificationsService } from './notifications.service';
import { PrismaPushTokensRepository } from './prisma-push-tokens.repository';
import { PushSender } from './push-sender';
import { PushTokensController } from './push-tokens.controller';
import { PushTokensRepository } from './push-tokens.repository';

@Module({
  imports: [SecurityModule, UsersModule],
  controllers: [PushTokensController],
  providers: [
    NotificationsService,
    { provide: PushTokensRepository, useClass: PrismaPushTokensRepository },
    { provide: PushSender, useClass: ExpoPushSender },
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
