import { Module } from '@nestjs/common';
import { PrismaUsersRepository } from './prisma-users.repository';
import { UsersRepository } from './users.repository';

/** Tách khỏi UsersModule để guard đăng nhập đọc được user mà không tạo vòng phụ thuộc. */
@Module({
  providers: [{ provide: UsersRepository, useClass: PrismaUsersRepository }],
  exports: [UsersRepository],
})
export class UsersDataModule {}
