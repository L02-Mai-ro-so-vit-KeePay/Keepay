import type { CreateReminderInput, CreateSettlementInput, PaymentQrInput } from '@keepay/shared';
import type { DebtLink } from '../entities/DebtLink';
import type { PaymentQr } from '../entities/PaymentQr';
import type { Settlement } from '../entities/Settlement';

export interface SettlementRepository {
  requestPaymentQr(groupId: string, input: PaymentQrInput): Promise<PaymentQr>;
  record(groupId: string, input: CreateSettlementInput): Promise<Settlement>;
  respond(groupId: string, settlementId: string, action: 'confirm' | 'reject'): Promise<Settlement>;
  cancel(groupId: string, settlementId: string): Promise<void>;
  sendReminder(groupId: string, input: CreateReminderInput): Promise<void>;
  /** Các link xem nợ tôi đã gửi trong nhóm và còn dùng được. */
  debtLinks(groupId: string): Promise<DebtLink[]>;
  createDebtLink(groupId: string, debtorId: string): Promise<DebtLink>;
  removeDebtLink(groupId: string, debtorId: string): Promise<void>;
}
