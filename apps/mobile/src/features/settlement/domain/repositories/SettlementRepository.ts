import type { CreateSettlementInput, PaymentQrInput } from '@keepay/shared';
import type { PaymentQr } from '../entities/PaymentQr';
import type { Settlement } from '../entities/Settlement';

export interface SettlementRepository {
  requestPaymentQr(groupId: string, input: PaymentQrInput): Promise<PaymentQr>;
  record(groupId: string, input: CreateSettlementInput): Promise<Settlement>;
  respond(groupId: string, settlementId: string, action: 'confirm' | 'reject'): Promise<Settlement>;
  cancel(groupId: string, settlementId: string): Promise<void>;
}
