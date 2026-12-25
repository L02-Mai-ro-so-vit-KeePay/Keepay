import type { SettlementRepository } from '../repositories/SettlementRepository';

/** Nhờ KeePay báo cho người nợ mà không nêu tên người nhắc. Có `expenseId` thì nhắc đúng khoản chi đó. */
export class SendReminderUseCase {
  constructor(private readonly repo: SettlementRepository) {}
  async execute(groupId: string, debtorId: string, expenseId?: string) {
    await this.repo.sendReminder(groupId, { debtorId, expenseId });
    return true;
  }
}
