import { Controller, Get, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import {
  addFriendSchema,
  inviteCodeSchema,
  type AddFriendInput,
  type InviteCodeInput,
} from '@keepay/shared';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { friendResult } from '../../common/openapi/responses';
import { ApiResult, RequireAuth, ZodBody } from '../../common/openapi/zod-openapi';
import { FriendsService } from './friends.service';

@ApiTags('Bạn bè')
@Controller('friends')
@RequireAuth()
export class FriendsController {
  constructor(private readonly friends: FriendsService) {}

  @Get()
  @ApiResult('Danh sách bạn bè', 200, z.array(friendResult))
  list(@CurrentUser() user: AuthUser) {
    return this.friends.list(user.id);
  }

  @Post()
  @ApiResult('Kết bạn bằng số điện thoại', 201, friendResult)
  addByPhone(
    @CurrentUser() user: AuthUser,
    @ZodBody(addFriendSchema, { phone: '0901234567' }) body: AddFriendInput,
  ) {
    return this.friends.addByPhone(user.id, body.phone);
  }

  /** Mở link/QR mời của người khác: hai người thành bạn ngay, không cần chấp nhận. */
  @Post('invite')
  @ApiResult('Kết bạn bằng mã mời', 201, friendResult)
  acceptInvite(
    @CurrentUser() user: AuthUser,
    @ZodBody(inviteCodeSchema, { code: 'AB12CD34' }) body: InviteCodeInput,
  ) {
    return this.friends.acceptInvite(user.id, body.code);
  }
}
