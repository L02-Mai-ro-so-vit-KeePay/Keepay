import type { AxiosInstance } from 'axios';
import type { CreateReminderInput, CreateSettlementInput, PaymentQrInput } from '@keepay/shared';
import type { DebtLink } from '../domain/entities/DebtLink';
import type { PaymentQr } from '../domain/entities/PaymentQr';
import type { Settlement } from '../domain/entities/Settlement';
import type { SettlementRepository } from '../domain/repositories/SettlementRepository';

export class SettlementRepositoryImpl implements SettlementRepository {
  constructor(private readonly http: AxiosInstance) {}
  requestPaymentQr(groupId: string, input: PaymentQrInput) {
    return this.http.post<PaymentQr>(`/groups/${groupId}/payment-qr`, input).then((r) => r.data);
  }
  record(groupId: string, input: CreateSettlementInput) {
    return this.http.post<Settlement>(`/groups/${groupId}/settlements`, input).then((r) => r.data);
  }
  respond(groupId: string, settlementId: string, action: 'confirm' | 'reject') {
    return this.http
      .post<Settlement>(`/groups/${groupId}/settlements/${settlementId}/${action}`)
      .then((r) => r.data);
  }
  async cancel(groupId: string, settlementId: string) {
    await this.http.delete(`/groups/${groupId}/settlements/${settlementId}`);
  }
  async sendReminder(groupId: string, input: CreateReminderInput) {
    await this.http.post(`/groups/${groupId}/reminders`, input);
  }
  debtLinks(groupId: string) {
    return this.http.get<DebtLink[]>(`/groups/${groupId}/debt-links`).then((r) => r.data);
  }
  createDebtLink(groupId: string, debtorId: string) {
    return this.http
      .post<DebtLink>(`/groups/${groupId}/debt-links`, { debtorId })
      .then((r) => r.data);
  }
  async removeDebtLink(groupId: string, debtorId: string) {
    await this.http.delete(`/groups/${groupId}/debt-links/${debtorId}`);
  }
}
