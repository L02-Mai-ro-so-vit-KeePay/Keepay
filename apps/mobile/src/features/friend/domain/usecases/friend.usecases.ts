import { emailSchema, parseInviteCode, phoneSchema, type FriendTargetInput } from '@keepay/shared';
import { AppError } from '@/core/error/AppError';
import { parseOrThrow } from '@/core/validation/parseOrThrow';
import type { GroupRepository } from '@/features/group/domain/repositories/GroupRepository';
import type { SummaryRepository } from '@/features/home/domain/repositories/SummaryRepository';
import { friendDebtsOf } from '../friendDebts';
import type { FoundPerson } from '../entities/FriendRequest';
import type { FriendRepository } from '../repositories/FriendRepository';

export class ListFriendsUseCase {
  constructor(private readonly repo: FriendRepository) {}
  execute() {
    return this.repo.list();
  }
}

/** Tìm theo số điện thoại hoặc email rồi cho xem là ai; chỉ gửi lời mời khi người dùng bấm. */
export class FindByContactUseCase {
  constructor(private readonly repo: FriendRepository) {}
  async execute(raw: string): Promise<FoundPerson> {
    const target = raw.includes('@')
      ? { email: parseOrThrow(emailSchema, raw) }
      : { phone: parseOrThrow(phoneSchema, raw) };
    return { target, candidate: await this.repo.lookup(target) };
  }
}

/** Đọc mã từ nội dung QR, link hoặc mã gõ tay. */
export function readInviteCode(raw: string): string {
  const code = parseInviteCode(raw);
  if (!code) throw new AppError('Đây không phải mã mời KeePay');
  return code;
}

export class FindByInviteUseCase {
  constructor(private readonly repo: FriendRepository) {}
  async execute(raw: string): Promise<FoundPerson> {
    const target = { code: readInviteCode(raw) };
    return { target, candidate: await this.repo.lookup(target) };
  }
}

export class ListFriendRequestsUseCase {
  constructor(private readonly repo: FriendRepository) {}
  execute() {
    return this.repo.requests();
  }
}

export class SendFriendRequestUseCase {
  constructor(private readonly repo: FriendRepository) {}
  execute(target: FriendTargetInput) {
    return this.repo.sendRequest(target);
  }
}

export class AcceptFriendRequestUseCase {
  constructor(private readonly repo: FriendRepository) {}
  execute(userId: string) {
    return this.repo.acceptRequest(userId);
  }
}

export class RemoveFriendRequestUseCase {
  constructor(private readonly repo: FriendRepository) {}
  execute(userId: string) {
    return this.repo.removeRequest(userId);
  }
}

export class UnfriendUseCase {
  constructor(private readonly repo: FriendRepository) {}
  execute(userId: string) {
    return this.repo.unfriend(userId);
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
    const open = groups.filter((g) => g.net !== 0 || g.open !== 0);
    const balances = await Promise.all(open.map((g) => this.groups.balances(g.id)));
    return friendDebtsOf(
      meId,
      open.map((g, i) => ({ groupId: g.id, groupName: g.name, balances: balances[i]! })),
    );
  }
}
