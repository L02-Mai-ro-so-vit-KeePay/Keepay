import { addFriendSchema, parseInviteCode } from '@keepay/shared';
import { AppError } from '@/core/error/AppError';
import { parseOrThrow } from '@/core/validation/parseOrThrow';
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
