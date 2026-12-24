import type { AxiosInstance } from 'axios';
import type { CreateSettlementInput, PaymentQrInput } from '@keepay/shared';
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
}
