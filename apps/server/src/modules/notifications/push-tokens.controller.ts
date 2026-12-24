import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { pushTokenSchema, type PushTokenInput } from '@keepay/shared';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { NotificationsService } from './notifications.service';

@Controller('users/me/push-tokens')
@UseGuards(JwtAuthGuard)
export class PushTokensController {
  constructor(private readonly notifications: NotificationsService) {}

  @Post()
  @HttpCode(204)
  async register(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(pushTokenSchema)) body: PushTokenInput,
  ) {
    await this.notifications.registerToken(user.id, body.token);
  }

  /** Gọi khi đăng xuất để máy này không nhận thông báo của tài khoản cũ. */
  @Post('remove')
  @HttpCode(204)
  async remove(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(pushTokenSchema)) body: PushTokenInput,
  ) {
    await this.notifications.removeToken(user.id, body.token);
  }
}
