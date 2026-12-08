import { addMemberSchema, createGroupSchema } from '@keepay/shared';
import { parseOrThrow } from '@/core/validation/parseOrThrow';
import type { GroupRepository } from '../repositories/GroupRepository';

export class ListGroupsUseCase {
  constructor(private readonly repo: GroupRepository) {}
  execute() {
    return this.repo.list();
  }
}
export class CreateGroupUseCase {
  constructor(private readonly repo: GroupRepository) {}
  execute(raw: { name: string }) {
    const input = parseOrThrow(createGroupSchema, { name: raw.name.trim(), memberIds: [] });
    return this.repo.create(input);
  }
}
export class GetGroupDetailUseCase {
  constructor(private readonly repo: GroupRepository) {}
  execute(groupId: string) {
    return this.repo.get(groupId);
  }
}
export class GetGroupBalancesUseCase {
  constructor(private readonly repo: GroupRepository) {}
  execute(groupId: string) {
    return this.repo.balances(groupId);
  }
}
/** Chỉ thêm được bạn bè (server kiểm tra lại). */
export class AddMemberUseCase {
  constructor(private readonly repo: GroupRepository) {}
  execute(groupId: string, userId: string) {
    const input = parseOrThrow(addMemberSchema, { userId });
    return this.repo.addMember(groupId, input.userId);
  }
}
