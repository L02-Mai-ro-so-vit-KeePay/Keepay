import { Module } from '@nestjs/common';
import { SecurityModule } from '../../common/security/security.module';
import { UsersDataModule } from './users-data.module';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [SecurityModule, UsersDataModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService, UsersDataModule],
})
export class UsersModule {}
