import { addFriendSchema, parseInviteCode } from '@keepay/shared';
import { AppError } from '@/core/error/AppError';
import { parseOrThrow } from '@/core/validation/parseOrThrow';
import type { GroupRepository } from '@/features/group/domain/repositories/GroupRepository';
import type { SummaryRepository } from '@/features/home/domain/repositories/SummaryRepository';
import { friendDebtsOf } from '../friendDebts';
import type { FriendRepository } from '../repositories/FriendRepository';

export class ListFriendsUseCase {
  constructor(private readonly repo: FriendRepository) {}
  execute() {
    return this.repo.list();
  }
}

export class AddFriendByPhoneUseCase {
  constructor(private readonly repo: FriendRepository) {}
  execute(phone: string) {
    return this.repo.addByPhone(parseOrThrow(addFriendSchema, { phone }).phone);
  }
}

/** Nhận nội dung QR/link/mã gõ tay; chỉ gọi API khi đúng định dạng mã mời KeePay. */
export class AcceptInviteUseCase {
  constructor(private readonly repo: FriendRepository) {}
  execute(raw: string) {
    const code = parseInviteCode(raw);
    if (!code) throw new AppError('Đây không phải mã mời KeePay');
    return this.repo.acceptInvite(code);
  }
}

/** Số nợ giữa tôi và từng người; chỉ đọc công nợ của những nhóm tôi chưa huề. */
export class GetFriendDebtsUseCase {
  constructor(
    private readonly summary: SummaryRepository,
    private readonly groups: GroupRepository,
  ) {}
  async execute(meId: string) {
    const { groups } = await this.summary.get();
    const open = groups.filter((g) => g.net !== 0);
    const balances = await Promise.all(open.map((g) => this.groups.balances(g.id)));
    return friendDebtsOf(
      meId,
      open.map((g, i) => ({ groupId: g.id, groupName: g.name, balances: balances[i]! })),
    );
  }
}
