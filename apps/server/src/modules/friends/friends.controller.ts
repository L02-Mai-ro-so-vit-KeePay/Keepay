import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import {
  addFriendSchema,
  inviteCodeSchema,
  type AddFriendInput,
  type InviteCodeInput,
} from '@keepay/shared';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { FriendsService } from './friends.service';

@Controller('friends')
@UseGuards(JwtAuthGuard)
export class FriendsController {
  constructor(private readonly friends: FriendsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.friends.list(user.id);
  }

  @Post()
  addByPhone(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(addFriendSchema)) body: AddFriendInput,
  ) {
    return this.friends.addByPhone(user.id, body.phone);
  }

  /** Mở link/QR mời của người khác: hai người thành bạn ngay, không cần chấp nhận. */
  @Post('invite')
  acceptInvite(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(inviteCodeSchema)) body: InviteCodeInput,
  ) {
    return this.friends.acceptInvite(user.id, body.code);
  }
}
