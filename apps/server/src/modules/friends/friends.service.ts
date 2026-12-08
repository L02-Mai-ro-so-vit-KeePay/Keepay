import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import type { UserRecord } from '../users/users.types';
import { FriendsRepository } from './friends.repository';
import type { FriendRecord } from './friends.types';

@Injectable()
export class FriendsService {
  constructor(
    private readonly friends: FriendsRepository,
    private readonly users: UsersService,
  ) {}

  list(userId: string) {
    return this.friends.list(userId);
  }

  async addByPhone(userId: string, phone: string): Promise<FriendRecord> {
    const other = await this.users.findByPhone(phone);
    if (!other) throw new NotFoundException('Chưa có ai dùng KeePay với số điện thoại này');
    return this.befriend(userId, other);
  }

  async acceptInvite(userId: string, code: string): Promise<FriendRecord> {
    const other = await this.users.findByInviteCode(code);
    if (!other) throw new NotFoundException('Mã mời không tồn tại');
    return this.befriend(userId, other);
  }

  /** Ném 400 nếu có người không phải bạn của `userId`. Dùng khi tạo nhóm / thêm thành viên. */
  async requireFriends(userId: string, ids: string[]) {
    const others = [...new Set(ids.filter((id) => id !== userId))];
    const friendIds = await this.friends.filterFriendIds(userId, others);
    if (friendIds.length !== others.length)
      throw new BadRequestException('Chỉ thêm được bạn bè vào nhóm');
  }

  private async befriend(userId: string, other: UserRecord): Promise<FriendRecord> {
    if (other.id === userId) throw new BadRequestException('Không thể kết bạn với chính mình');
    await this.friends.addPair(userId, other.id);
    return { id: other.id, displayName: other.displayName, phone: other.phone };
  }
}
