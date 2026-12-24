import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { loadEnv } from '../../config/env';
import { UsersDataModule } from '../../modules/users/users-data.module';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';

/** JWT + guard dùng chung. Module nào có @UseGuards(JwtAuthGuard) chỉ cần import module này. */
@Module({
  imports: [
    UsersDataModule,
    JwtModule.registerAsync({
      useFactory: () => ({ secret: loadEnv().JWT_SECRET, signOptions: { expiresIn: '7d' } }),
    }),
  ],
  providers: [JwtAuthGuard],
  exports: [JwtModule, JwtAuthGuard, UsersDataModule],
})
export class SecurityModule {}
