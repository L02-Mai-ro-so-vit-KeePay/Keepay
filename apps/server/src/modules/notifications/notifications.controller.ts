import { Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  activityQuerySchema,
  readNotificationsSchema,
  type ActivityQuery,
  type ReadNotificationsInput,
} from '@keepay/shared';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { notificationsResult } from '../../common/openapi/responses';
import {
  ApiNoContent,
  ApiResult,
  RequireAuth,
  ZodBody,
  ZodQuery,
} from '../../common/openapi/zod-openapi';
import { NotificationsService } from './notifications.service';

@ApiTags('Thông báo')
@Controller('users/me/notifications')
@RequireAuth()
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @ApiResult('Thông báo của tôi, mới nhất trước', 200, notificationsResult)
  list(@CurrentUser() user: AuthUser, @ZodQuery(activityQuerySchema) query: ActivityQuery) {
    return this.notifications.list(user.id, query);
  }

  @Post('read')
  @HttpCode(204)
  @ApiNoContent('Đánh dấu đã xem mọi thông báo tới thời điểm này')
  async read(
    @CurrentUser() user: AuthUser,
    @ZodBody(readNotificationsSchema, { until: '2026-12-24T09:00:00.000Z' })
    body: ReadNotificationsInput,
  ) {
    await this.notifications.markRead(user.id, body.until);
  }
}
