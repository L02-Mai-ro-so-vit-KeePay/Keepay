import { Body, Controller, Delete, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import {
  createSettlementSchema,
  paymentQrSchema,
  type CreateSettlementInput,
  type PaymentQrInput,
} from '@keepay/shared';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { SettlementsService } from './settlements.service';

@Controller('groups/:groupId')
@UseGuards(JwtAuthGuard)
export class SettlementsController {
  constructor(private readonly settlements: SettlementsService) {}

  @Post('settlements')
  create(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @Body(new ZodValidationPipe(createSettlementSchema)) body: CreateSettlementInput,
  ) {
    return this.settlements.create(groupId, user.id, body);
  }

  @Post('settlements/:settlementId/confirm')
  @HttpCode(200)
  confirm(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @Param('settlementId') settlementId: string,
  ) {
    return this.settlements.confirm(groupId, settlementId, user.id);
  }

  @Post('settlements/:settlementId/reject')
  @HttpCode(200)
  reject(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @Param('settlementId') settlementId: string,
  ) {
    return this.settlements.reject(groupId, settlementId, user.id);
  }

  @Delete('settlements/:settlementId')
  @HttpCode(204)
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @Param('settlementId') settlementId: string,
  ) {
    return this.settlements.cancel(groupId, settlementId, user.id);
  }

  @Post('payment-qr')
  paymentQr(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @Body(new ZodValidationPipe(paymentQrSchema)) body: PaymentQrInput,
  ) {
    return this.settlements.paymentQr(groupId, user.id, body);
  }
}
