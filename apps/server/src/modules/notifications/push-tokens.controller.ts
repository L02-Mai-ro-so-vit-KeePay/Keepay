import { Controller, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { pushTokenSchema, type PushTokenInput } from '@keepay/shared';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import {} from '../../common/openapi/responses';
import { ApiNoContent, RequireAuth, ZodBody } from '../../common/openapi/zod-openapi';
import { NotificationsService } from './notifications.service';

@ApiTags('Thông báo')
@Controller('users/me/push-tokens')
@RequireAuth()
export class PushTokensController {
  constructor(private readonly notifications: NotificationsService) {}

  @Post()
  @HttpCode(204)
  @ApiNoContent('Đăng ký nhận thông báo đẩy')
  async register(
    @CurrentUser() user: AuthUser,
    @ZodBody(pushTokenSchema, { token: 'ExponentPushToken[xxxxxxxx]' }) body: PushTokenInput,
  ) {
    await this.notifications.registerToken(user.id, body.token);
  }

  /** Gọi khi đăng xuất để máy này không nhận thông báo của tài khoản cũ. */
  @Post('remove')
  @HttpCode(204)
  @ApiNoContent('Gỡ máy khỏi danh sách nhận thông báo')
  async remove(
    @CurrentUser() user: AuthUser,
    @ZodBody(pushTokenSchema, { token: 'ExponentPushToken[xxxxxxxx]' }) body: PushTokenInput,
  ) {
    await this.notifications.removeToken(user.id, body.token);
  }
}
