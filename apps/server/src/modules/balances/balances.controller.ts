import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { balancesResult } from '../../common/openapi/responses';
import { ApiResult, RequireAuth } from '../../common/openapi/zod-openapi';
import { BalancesService } from './balances.service';

@ApiTags('Công nợ')
@Controller('groups/:groupId/balances')
@RequireAuth()
export class BalancesController {
  constructor(private readonly balances: BalancesService) {}

  @Get()
  @ApiResult('Số dư và nợ rút gọn của nhóm', 200, balancesResult)
  get(@CurrentUser() user: AuthUser, @Param('groupId') groupId: string) {
    return this.balances.getGroupBalances(groupId, user.id);
  }
}
