import { Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { createReminderSchema, type CreateReminderInput } from '@keepay/shared';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { ApiNoContent, RequireAuth, ZodBody } from '../../common/openapi/zod-openapi';
import { RemindersService } from './reminders.service';

@ApiTags('Nhắc nợ')
@Controller('groups/:groupId/reminders')
@RequireAuth()
export class RemindersController {
  constructor(private readonly reminders: RemindersService) {}

  @Post()
  @HttpCode(204)
  @ApiNoContent('Nhờ KeePay nhắc người đang nợ tôi, không nêu tên tôi')
  async send(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @ZodBody(createReminderSchema, { debtorId: 'id-nguoi-no', expenseId: 'id-khoan-chi' })
    body: CreateReminderInput,
  ) {
    await this.reminders.send(groupId, user.id, body);
  }
}
