import { Controller, Delete, HttpCode, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  createSettlementSchema,
  paymentQrSchema,
  type CreateSettlementInput,
  type PaymentQrInput,
} from '@keepay/shared';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { paymentQrResult, settlementResult } from '../../common/openapi/responses';
import { ApiNoContent, ApiResult, RequireAuth, ZodBody } from '../../common/openapi/zod-openapi';
import { SettlementsService } from './settlements.service';

@ApiTags('Trả tiền')
@Controller('groups/:groupId')
@RequireAuth()
export class SettlementsController {
  constructor(private readonly settlements: SettlementsService) {}

  @Post('settlements')
  @ApiResult(
    'Ghi lần trả tiền: người trả báo thì chờ xác nhận, người nhận ghi thì xong luôn',
    201,
    settlementResult,
  )
  create(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @ZodBody(createSettlementSchema, {
      fromUserId: 'id-nguoi-tra',
      toUserId: 'id-nguoi-nhan',
      amount: 50000,
    })
    body: CreateSettlementInput,
  ) {
    return this.settlements.create(groupId, user.id, body);
  }

  @Post('settlements/:settlementId/confirm')
  @HttpCode(200)
  @ApiResult('Người nhận xác nhận đã nhận tiền', 200, settlementResult)
  confirm(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @Param('settlementId') settlementId: string,
  ) {
    return this.settlements.confirm(groupId, settlementId, user.id);
  }

  @Post('settlements/:settlementId/reject')
  @HttpCode(200)
  @ApiResult('Người nhận báo chưa nhận được tiền', 200, settlementResult)
  reject(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @Param('settlementId') settlementId: string,
  ) {
    return this.settlements.reject(groupId, settlementId, user.id);
  }

  @Delete('settlements/:settlementId')
  @HttpCode(204)
  @ApiNoContent('Người trả huỷ lần báo đang chờ')
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @Param('settlementId') settlementId: string,
  ) {
    return this.settlements.cancel(groupId, settlementId, user.id);
  }

  @Post('payment-qr')
  @ApiResult('Tạo mã VietQR để chuyển tiền', 201, paymentQrResult)
  paymentQr(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @ZodBody(paymentQrSchema, { toUserId: 'id-nguoi-nhan', amount: 50000 }) body: PaymentQrInput,
  ) {
    return this.settlements.paymentQr(groupId, user.id, body);
  }
}
