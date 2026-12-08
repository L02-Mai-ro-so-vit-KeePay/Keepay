import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { activityQuerySchema, type ActivityQuery } from '@keepay/shared';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { OverviewService } from './overview.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class OverviewController {
  constructor(private readonly overview: OverviewService) {}

  @Get('groups/:groupId/activity')
  activity(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @Query(new ZodValidationPipe(activityQuerySchema)) query: ActivityQuery,
  ) {
    return this.overview.activity(groupId, user.id, query);
  }

  @Get('users/me/summary')
  summary(@CurrentUser() user: AuthUser) {
    return this.overview.summary(user.id);
  }
}
