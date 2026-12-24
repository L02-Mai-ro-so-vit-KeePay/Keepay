import { Controller, Get, Patch, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  bankAccountSchema,
  userSettingsSchema,
  type BankAccountInput,
  type UserSettingsInput,
} from '@keepay/shared';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { bankAccountResult, profileResult } from '../../common/openapi/responses';
import { ApiResult, RequireAuth, ZodBody } from '../../common/openapi/zod-openapi';
import { UsersService } from './users.service';

@ApiTags('Tài khoản')
@Controller('users')
@RequireAuth()
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  @ApiResult('Hồ sơ của tôi', 200, profileResult)
  me(@CurrentUser() user: AuthUser) {
    return this.users.getProfile(user.id);
  }

  @Patch('me/settings')
  @ApiResult('Bật hoặc tắt thông báo', 200, profileResult)
  updateSettings(
    @CurrentUser() user: AuthUser,
    @ZodBody(userSettingsSchema, { notificationsEnabled: true }) body: UserSettingsInput,
  ) {
    return this.users.updateSettings(user.id, body);
  }

  @Put('me/bank-account')
  @ApiResult('Lưu tài khoản ngân hàng nhận tiền', 200, bankAccountResult)
  setBankAccount(
    @CurrentUser() user: AuthUser,
    @ZodBody(bankAccountSchema, {
      bankBin: '970436',
      accountNumber: '0123456789',
      accountHolder: 'NGUYEN MINH ANH',
    })
    body: BankAccountInput,
  ) {
    return this.users.setBankAccount(user.id, body);
  }
}
