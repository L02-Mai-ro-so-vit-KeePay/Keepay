import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { CreateGroupInput } from '@keepay/shared';
import { FriendsService } from '../friends/friends.service';
import { UsersService } from '../users/users.service';
import { GroupsRepository } from './groups.repository';
import type { GroupRecord } from './groups.types';

@Injectable()
export class GroupsService {
  constructor(
    private readonly groups: GroupsRepository,
    private readonly users: UsersService,
    private readonly friends: FriendsService,
  ) {}

  /** Nhóm chỉ gồm người tạo và bạn bè của họ (người lạ không thể bị kéo vào nhóm). */
  async create(creatorId: string, input: CreateGroupInput) {
    const memberIds = [...new Set([creatorId, ...input.memberIds])];
    await this.friends.requireFriends(creatorId, memberIds);
    return this.groups.create({ name: input.name, createdById: creatorId, memberIds });
  }

  listForUser(userId: string) {
    return this.groups.listForUser(userId);
  }

  /** Trả về nhóm nếu user là thành viên; ngược lại 404/403. Các module khác dùng hàm này để phân quyền. */
  async requireMember(groupId: string, userId: string): Promise<GroupRecord> {
    const group = await this.groups.findById(groupId);
    if (!group) throw new NotFoundException('Không tìm thấy nhóm');
    if (!group.memberIds.includes(userId)) throw new ForbiddenException('Bạn không thuộc nhóm này');
    return group;
  }

  /** Chi tiết nhóm kèm tên thành viên (client không cần gọi thêm API user). */
  async getDetail(groupId: string, actorId: string) {
    const group = await this.requireMember(groupId, actorId);
    const users = await this.users.findManyByIds(group.memberIds);
    const members = group.memberIds.flatMap((id) => {
      const u = users.find((x) => x.id === id);
      return u ? [{ id: u.id, displayName: u.displayName }] : [];
    });
    return { ...group, members };
  }

  /** Thành viên nhóm chỉ thêm được bạn bè của chính mình vào nhóm. */
  async addMember(groupId: string, actorId: string, userId: string) {
    await this.requireMember(groupId, actorId);
    await this.friends.requireFriends(actorId, [userId]);
    await this.groups.addMember(groupId, userId);
    return this.getDetail(groupId, actorId);
  }
}
