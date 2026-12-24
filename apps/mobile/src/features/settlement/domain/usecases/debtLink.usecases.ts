import type { SettlementRepository } from '../repositories/SettlementRepository';

/** Link tôi đã gửi cho người này và còn dùng được. */
export class FindDebtLinkUseCase {
  constructor(private readonly repo: SettlementRepository) {}
  async execute(groupId: string, debtorId: string) {
    const links = await this.repo.debtLinks(groupId);
    return links.find((l) => l.debtorId === debtorId) ?? null;
  }
}

/** Đã có link thì server giữ link cũ và gia hạn. */
export class CreateDebtLinkUseCase {
  constructor(private readonly repo: SettlementRepository) {}
  execute(groupId: string, debtorId: string) {
    return this.repo.createDebtLink(groupId, debtorId);
  }
}

export class RemoveDebtLinkUseCase {
  constructor(private readonly repo: SettlementRepository) {}
  async execute(groupId: string, debtorId: string) {
    await this.repo.removeDebtLink(groupId, debtorId);
    return true;
  }
}
