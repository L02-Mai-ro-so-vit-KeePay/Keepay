import type { ProfileRepository } from '@/features/profile/domain/repositories/ProfileRepository';
import { hasBankApp } from '../bankApp';
import type { PayingBankStore } from '../repositories/PayingBankStore';

/** Ngân hàng đã chọn lần trước; lần đầu thì gợi ý ngân hàng của tài khoản nhận tiền. */
export class GetPayingBankUseCase {
  constructor(
    private readonly store: PayingBankStore,
    private readonly profile: ProfileRepository,
  ) {}
  async execute(): Promise<string | null> {
    const saved = await this.store.get();
    if (hasBankApp(saved)) return saved;
    const own = (await this.profile.get()).bankAccount?.bankBin;
    return hasBankApp(own) ? own : null;
  }
}

export class SavePayingBankUseCase {
  constructor(private readonly store: PayingBankStore) {}
  execute(bin: string) {
    return this.store.save(bin);
  }
}
