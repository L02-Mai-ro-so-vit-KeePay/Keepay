import { Module } from '@nestjs/common';
import { SecurityModule } from '../../common/security/security.module';
import { AuthModule } from '../auth/auth.module';
import { GroupsModule } from '../groups/groups.module';
import { UploadsModule } from '../uploads/uploads.module';
import { UsersModule } from '../users/users.module';
import { AccountController } from './account.controller';
import { AccountService } from './account.service';

/** Thao tác của chủ tài khoản cần cả đăng nhập, nhóm và ảnh, nên tách khỏi UsersModule. */
@Module({
  imports: [SecurityModule, AuthModule, UsersModule, GroupsModule, UploadsModule],
  controllers: [AccountController],
  providers: [AccountService],
})
export class AccountModule {}
