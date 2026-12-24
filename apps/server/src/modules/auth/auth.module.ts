import { Module } from '@nestjs/common';
import { SecurityModule } from '../../common/security/security.module';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LoginAttempts } from './login-attempts';

@Module({
  imports: [SecurityModule, UsersModule],
  controllers: [AuthController],
  providers: [AuthService, LoginAttempts],
})
export class AuthModule {}
