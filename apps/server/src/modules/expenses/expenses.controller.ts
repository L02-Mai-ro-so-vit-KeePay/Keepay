import { Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { createExpenseSchema, type CreateExpenseInput } from '@keepay/shared';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { expenseResult } from '../../common/openapi/responses';
import { ApiNoContent, ApiResult, RequireAuth, ZodBody } from '../../common/openapi/zod-openapi';
import { ExpensesService } from './expenses.service';

const expenseExample = {
  description: 'Ăn tối',
  amount: 100000,
  paidById: 'id-minh-anh',
  splits: [
    { userId: 'id-minh-anh', amount: 50000 },
    { userId: 'id-ban-be', amount: 50000 },
  ],
};

@ApiTags('Khoản chi')
@Controller('groups/:groupId/expenses')
@RequireAuth()
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Post()
  @ApiResult('Ghi khoản chi', 201, expenseResult)
  create(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @ZodBody(createExpenseSchema, expenseExample) body: CreateExpenseInput,
  ) {
    return this.expenses.create(groupId, user.id, body);
  }

  @Get()
  @ApiResult('Các khoản chi của nhóm', 200, z.array(expenseResult))
  list(@CurrentUser() user: AuthUser, @Param('groupId') groupId: string) {
    return this.expenses.list(groupId, user.id);
  }

  @Get(':expenseId')
  @ApiResult('Chi tiết khoản chi', 200, expenseResult)
  get(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @Param('expenseId') expenseId: string,
  ) {
    return this.expenses.get(groupId, expenseId, user.id);
  }

  @Put(':expenseId')
  @ApiResult('Sửa khoản chi (chỉ người trả hộ, khi chưa ai trả)', 200, expenseResult)
  update(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @Param('expenseId') expenseId: string,
    @ZodBody(createExpenseSchema, expenseExample) body: CreateExpenseInput,
  ) {
    return this.expenses.update(groupId, expenseId, user.id, body);
  }

  @Delete(':expenseId')
  @HttpCode(204)
  @ApiNoContent('Xoá khoản chi (chỉ người trả hộ, khi chưa ai trả)')
  remove(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @Param('expenseId') expenseId: string,
  ) {
    return this.expenses.remove(groupId, expenseId, user.id);
  }
}
