import { createSettlementSchema, paymentQrSchema } from '@keepay/shared';
import { parseOrThrow } from '@/core/validation/parseOrThrow';
import type { SettlementRepository } from '../repositories/SettlementRepository';

export class GetPaymentQrUseCase {
  constructor(private readonly repo: SettlementRepository) {}
  execute(groupId: string, raw: { toUserId: string; amount: number }) {
    return this.repo.requestPaymentQr(groupId, parseOrThrow(paymentQrSchema, raw));
  }
}
export class RecordSettlementUseCase {
  constructor(private readonly repo: SettlementRepository) {}
  execute(
    groupId: string,
    raw: { fromUserId: string; toUserId: string; amount: number; expenseId?: string },
  ) {
    return this.repo.record(groupId, parseOrThrow(createSettlementSchema, raw));
  }
}

/** Người nhận tiền xác nhận / báo chưa nhận được một lần trả đang chờ. */
export class RespondSettlementUseCase {
  constructor(private readonly repo: SettlementRepository) {}
  execute(groupId: string, settlementId: string, action: 'confirm' | 'reject') {
    return this.repo.respond(groupId, settlementId, action);
  }
}

/** Người trả rút lại lần báo chuyển bấm nhầm, khi người nhận chưa trả lời. */
export class CancelSettlementUseCase {
  constructor(private readonly repo: SettlementRepository) {}
  async execute(groupId: string, settlementId: string) {
    await this.repo.cancel(groupId, settlementId);
    return true;
  }
}
