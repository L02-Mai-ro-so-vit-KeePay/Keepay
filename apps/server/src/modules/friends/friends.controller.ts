import { Controller, Delete, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { friendTargetSchema, type FriendTargetInput } from '@keepay/shared';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import {
  friendCandidateResult,
  friendRequestsResult,
  friendResult,
} from '../../common/openapi/responses';
import { ApiNoContent, ApiResult, RequireAuth, ZodBody } from '../../common/openapi/zod-openapi';
import { FriendsService } from './friends.service';

/** Chặn việc dò hàng loạt số điện thoại, email để lấy tên, và gửi lời mời dồn dập. */
const LookupThrottle = () => Throttle({ default: { ttl: 60_000, limit: 30 } });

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

  /** Dùng POST để số điện thoại và email không nằm trong URL và log. */
  @LookupThrottle()
  @Post('lookup')
  @HttpCode(200)
  @ApiResult(
    'Tìm người theo số điện thoại, email đã xác nhận hoặc mã mời',
    200,
    friendCandidateResult,
  )
  lookup(
    @CurrentUser() user: AuthUser,
    @ZodBody(friendTargetSchema, { phone: '0901234567' }) body: FriendTargetInput,
  ) {
    return this.friends.lookup(user.id, body);
  }

  @Get('requests')
  @ApiResult('Lời mời đang chờ, cả nhận và gửi', 200, friendRequestsResult)
  requests(@CurrentUser() user: AuthUser) {
    return this.friends.requests(user.id);
  }

  @LookupThrottle()
  @Post('requests')
  @ApiResult(
    'Gửi lời mời kết bạn; người kia đã mời trước thì kết bạn luôn',
    201,
    friendCandidateResult,
  )
  request(
    @CurrentUser() user: AuthUser,
    @ZodBody(friendTargetSchema, { code: 'AB12CD34' }) body: FriendTargetInput,
  ) {
    return this.friends.request(user.id, body);
  }

  @Post('requests/:userId/accept')
  @HttpCode(200)
  @ApiResult('Đồng ý lời mời', 200, friendResult)
  accept(@CurrentUser() user: AuthUser, @Param('userId') fromUserId: string) {
    return this.friends.accept(user.id, fromUserId);
  }

  @Delete('requests/:userId')
  @HttpCode(204)
  @ApiNoContent('Từ chối lời mời nhận được hoặc thu hồi lời mời đã gửi')
  async removeRequest(@CurrentUser() user: AuthUser, @Param('userId') otherId: string) {
    await this.friends.removeRequest(user.id, otherId);
  }

  @Delete(':userId')
  @HttpCode(204)
  @ApiNoContent('Huỷ kết bạn')
  async unfriend(@CurrentUser() user: AuthUser, @Param('userId') friendId: string) {
    await this.friends.unfriend(user.id, friendId);
  }
}
