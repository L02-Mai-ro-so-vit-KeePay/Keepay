import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { FriendTargetInput } from '@keepay/shared';
import { NotificationsService } from '../notifications/notifications.service';
import { UsersService } from '../users/users.service';
import { toPublicUser, type PublicUser, type UserRecord } from '../users/users.types';
import { FriendsRepository } from './friends.repository';
import { toFriend, type FriendRecord, type FriendRelation } from './friends.types';

type Candidate = PublicUser & { relation: FriendRelation };

@Injectable()
export class FriendsService {
  constructor(
    private readonly friends: FriendsRepository,
    private readonly users: UsersService,
    private readonly notifications: NotificationsService,
  ) {}

  list(userId: string) {
    return this.friends.list(userId);
  }

  requests(userId: string) {
    return this.friends.requests(userId);
  }

  /** Xem người có số, email hoặc mã mời này là ai, chưa gửi gì cho họ. */
  async lookup(userId: string, target: FriendTargetInput): Promise<Candidate> {
    const other = await this.findTarget(target);
    return { ...toPublicUser(other), relation: await this.friends.relation(userId, other.id) };
  }

  /** Quét QR hay mở link cũng chỉ gửi lời mời; người kia đồng ý thì mới thành bạn. */
  async request(userId: string, target: FriendTargetInput): Promise<Candidate> {
    const other = await this.findTarget(target);
    if (other.id === userId) throw new BadRequestException('Không thể kết bạn với chính mình');
    const outcome = await this.friends.request(userId, other.id);
    if (outcome === 'gone') throw new NotFoundException('Người này không còn dùng KeePay');
    if (outcome === 'sent') void this.notifyRequested(userId, other.id);
    if (outcome === 'accepted') void this.notifyAccepted(userId, other.id);
    const isFriend = outcome === 'accepted' || outcome === 'already-friends';
    return { ...toPublicUser(other), relation: isFriend ? 'friend' : 'outgoing' };
  }

  async accept(userId: string, fromUserId: string): Promise<FriendRecord> {
    if (!(await this.friends.accept(userId, fromUserId)))
      throw new NotFoundException('Lời mời này không còn nữa');
    void this.notifyAccepted(userId, fromUserId);
    const [friend] = await this.users.findManyByIds([fromUserId]);
    return toFriend(friend!);
  }

  /** Từ chối lời mời nhận được hoặc thu hồi lời mời đã gửi; không báo cho bên kia. */
  removeRequest(userId: string, otherId: string) {
    return this.friends.removeRequest(userId, otherId);
  }

  /** Nhóm chung và công nợ giữ nguyên, chỉ không thêm nhau vào nhóm mới được nữa. */
  unfriend(userId: string, friendId: string) {
    return this.friends.unfriend(userId, friendId);
  }

  /** Ném 400 nếu có người không phải bạn của `userId`. Dùng khi tạo nhóm / thêm thành viên. */
  async requireFriends(userId: string, ids: string[]) {
    const others = [...new Set(ids.filter((id) => id !== userId))];
    const friendIds = await this.friends.filterFriendIds(userId, others);
    if (friendIds.length !== others.length)
      throw new BadRequestException('Chỉ thêm được bạn bè vào nhóm');
  }

  private async findTarget(target: FriendTargetInput) {
    if ('phone' in target)
      return this.found(
        await this.users.findByPhone(target.phone),
        'Chưa có ai dùng KeePay với số điện thoại này',
      );
    if ('email' in target)
      return this.found(
        await this.users.findByEmail(target.email),
        'Chưa có ai xác nhận email này trên KeePay',
      );
    return this.found(await this.users.findByInviteCode(target.code), 'Mã mời không tồn tại');
  }

  private found(user: UserRecord | null, notFound: string): UserRecord {
    if (!user) throw new NotFoundException(notFound);
    return user;
  }

  private async notifyRequested(actorId: string, toUserId: string) {
    await this.notify(
      actorId,
      toUserId,
      'Lời mời kết bạn',
      'muốn kết bạn với bạn',
      'friend_request',
    );
  }

  private async notifyAccepted(actorId: string, toUserId: string) {
    await this.notify(actorId, toUserId, 'Bạn mới', 'đã đồng ý kết bạn', 'friend_accepted');
  }

  private async notify(
    actorId: string,
    userId: string,
    title: string,
    did: string,
    type: 'friend_request' | 'friend_accepted',
  ) {
    const [actor] = await this.users.findManyByIds([actorId]);
    await this.notifications.notifyEach([
      {
        userId,
        notice: { title, body: `${actor?.displayName ?? 'Ai đó'} ${did}`, data: { type } },
      },
    ]);
  }
}
