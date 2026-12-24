import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { activityQuerySchema, type ActivityQuery } from '@keepay/shared';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { activityResult, summaryResult } from '../../common/openapi/responses';
import { ApiResult, RequireAuth, ZodQuery } from '../../common/openapi/zod-openapi';
import { OverviewService } from './overview.service';

@ApiTags('Tổng quan')
@Controller()
@RequireAuth()
export class OverviewController {
  constructor(private readonly overview: OverviewService) {}

  @Get('groups/:groupId/activity')
  @ApiResult('Lịch sử nhóm, mới nhất trước', 200, activityResult)
  activity(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @ZodQuery(activityQuerySchema) query: ActivityQuery,
  ) {
    return this.overview.activity(groupId, user.id, query);
  }

  @Get('users/me/summary')
  @ApiResult('Tổng nhận, tổng trả và việc cần làm', 200, summaryResult)
  summary(@CurrentUser() user: AuthUser) {
    return this.overview.summary(user.id);
  }
}
