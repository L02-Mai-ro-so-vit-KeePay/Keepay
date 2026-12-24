import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { formatCurrency, type CreateGroupInput } from '@keepay/shared';
import { computeNetBalances } from '../balances/debt-simplifier';
import { FriendsService } from '../friends/friends.service';
import type { GroupLedger } from '../settlements/settlements.types';
import { UsersService } from '../users/users.service';
import { toPublicUser } from '../users/users.types';
import { GroupsRepository } from './groups.repository';
import type { GroupRecord } from './groups.types';

/**
 * Phải huề và không còn lần chuyển đang chờ, vì rời rồi thì không trả hay xác nhận được nữa.
 * `blocked` là việc bị từ chối, `where` là nơi còn nợ; cả hai được ghép vào thông báo.
 */
function assertSettled(
  { expenses, settlements }: GroupLedger,
  userId: string,
  blocked: string,
  where = '',
) {
  const waiting = settlements.some(
    (s) => s.status === 'PENDING' && (s.fromUserId === userId || s.toUserId === userId),
  );
  if (waiting)
    throw new ConflictException(
      `Còn lần chuyển đang chờ xác nhận${where} nên bạn chưa ${blocked} được`,
    );
  const confirmed = settlements.filter((s) => s.status === 'CONFIRMED');
  const net = computeNetBalances(expenses, confirmed)[userId] ?? 0;
  if (net !== 0)
    throw new ConflictException(
      net < 0
        ? `Bạn còn cần trả ${formatCurrency(-net)}${where} nên chưa ${blocked} được`
        : `Bạn còn được nhận ${formatCurrency(net)}${where} nên chưa ${blocked} được`,
    );
}

function assertAllSettled({ expenses, settlements }: GroupLedger) {
  if (settlements.some((s) => s.status === 'PENDING'))
    throw new ConflictException('Còn lần chuyển đang chờ xác nhận nên chưa lưu trữ nhóm được');
  const confirmed = settlements.filter((s) => s.status === 'CONFIRMED');
  if (Object.values(computeNetBalances(expenses, confirmed)).some((net) => net !== 0))
    throw new ConflictException('Nhóm còn khoản nợ chưa trả nên chưa lưu trữ được');
}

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

  /** Chi tiết nhóm kèm tên thành viên và người đã rời (client không cần gọi thêm API user). */
  async getDetail(groupId: string, actorId: string) {
    const group = await this.requireMember(groupId, actorId);
    const users = await this.users.findManyByIds([...group.memberIds, ...group.formerMemberIds]);
    const named = (ids: string[]) =>
      ids.flatMap((id) => {
        const u = users.find((x) => x.id === id);
        return u ? [toPublicUser(u)] : [];
      });
    return {
      ...group,
      members: named(group.memberIds),
      formerMembers: named(group.formerMemberIds),
    };
  }

  async rename(groupId: string, actorId: string, name: string) {
    await this.requireMember(groupId, actorId);
    await this.groups.rename(groupId, name);
    return this.getDetail(groupId, actorId);
  }

  /** Lưu trữ cho cả nhóm nên mọi người đều phải huề; ai trong nhóm cũng mở lại được. */
  async setArchived(groupId: string, actorId: string, archived: boolean) {
    await this.requireMember(groupId, actorId);
    if (archived) await this.groups.archive(groupId, assertAllSettled);
    else await this.groups.unarchive(groupId);
    return this.getDetail(groupId, actorId);
  }

  async leave(groupId: string, actorId: string): Promise<void> {
    await this.requireMember(groupId, actorId);
    await this.groups.leave(groupId, actorId, (ledger) =>
      assertSettled(ledger, actorId, 'rời nhóm'),
    );
  }

  /** Rời mọi nhóm trước khi xoá tài khoản. */
  async leaveAll(userId: string): Promise<void> {
    await this.groups.leaveAll(userId, (ledger, name) =>
      assertSettled(ledger, userId, 'xoá tài khoản', ` trong nhóm ${name}`),
    );
  }

  /** Thành viên nhóm chỉ thêm được bạn bè của chính mình vào nhóm. */
  async addMember(groupId: string, actorId: string, userId: string) {
    await this.requireMember(groupId, actorId);
    await this.friends.requireFriends(actorId, [userId]);
    await this.groups.addMember(groupId, userId);
    return this.getDetail(groupId, actorId);
  }
}
