import { addMemberSchema, createGroupSchema, renameGroupSchema } from '@keepay/shared';
import { parseOrThrow } from '@/core/validation/parseOrThrow';
import type { GroupRepository } from '../repositories/GroupRepository';

/** Nhóm còn ghi được khoản chi, tức là chưa lưu trữ. */
export class ListOpenGroupsUseCase {
  constructor(private readonly repo: GroupRepository) {}
  async execute() {
    return (await this.repo.list()).filter((g) => !g.archivedAt);
  }
}
/** Chỉ lưu trữ được khi cả nhóm đã huề (server kiểm tra lại). */
export class SetGroupArchivedUseCase {
  constructor(private readonly repo: GroupRepository) {}
  execute(groupId: string, archived: boolean) {
    return this.repo.setArchived(groupId, archived);
  }
}
/** Nhóm tạo từ danh sách bạn bè; người tạo tự động là thành viên (server thêm). */
export class CreateGroupUseCase {
  constructor(private readonly repo: GroupRepository) {}
  execute(raw: { name: string; memberIds: string[] }) {
    const input = parseOrThrow(createGroupSchema, {
      name: raw.name.trim(),
      memberIds: raw.memberIds,
    });
    return this.repo.create(input);
  }
}
export class GetGroupActivityUseCase {
  constructor(private readonly repo: GroupRepository) {}
  execute(groupId: string, cursor: string | null) {
    return this.repo.activity(groupId, cursor);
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
export class RenameGroupUseCase {
  constructor(private readonly repo: GroupRepository) {}
  execute(groupId: string, name: string) {
    const input = parseOrThrow(renameGroupSchema, { name });
    return this.repo.rename(groupId, input.name);
  }
}
/** Chỉ rời được khi đã huề và không còn lần chuyển đang chờ (server kiểm tra lại). */
export class LeaveGroupUseCase {
  constructor(private readonly repo: GroupRepository) {}
  execute(groupId: string) {
    return this.repo.leave(groupId);
  }
}
