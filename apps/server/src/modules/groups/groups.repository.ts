import type { GroupLedger } from '../settlements/settlements.types';
import type { GroupRecord } from './groups.types';

export abstract class GroupsRepository {
  abstract create(data: {
    name: string;
    createdById: string;
    memberIds: string[];
  }): Promise<GroupRecord>;
  abstract findById(id: string): Promise<GroupRecord | null>;
  abstract listForUser(userId: string): Promise<GroupRecord[]>;
  /** Người đã rời được thêm lại thì trở thành thành viên như cũ. Nhóm đã lưu trữ thì ném 409. */
  abstract addMember(groupId: string, userId: string): Promise<void>;
  abstract rename(groupId: string, name: string): Promise<void>;
  /** Lưu trữ sau khi `assertAllowed` duyệt sổ hiện tại; tuần tự với việc ghi như `leave`. */
  abstract archive(groupId: string, assertAllowed: (ledger: GroupLedger) => void): Promise<void>;
  abstract unarchive(groupId: string): Promise<void>;
  /**
   * Cho rời nhóm sau khi `assertAllowed` duyệt sổ hiện tại (ném lỗi để từ chối). Đọc, kiểm tra và ghi
   * phải tuần tự với việc ghi khoản chi và lần trả, để không ai rời nhóm khi vừa phát sinh nợ.
   */
  abstract leave(
    groupId: string,
    userId: string,
    assertAllowed: (ledger: GroupLedger) => void,
  ): Promise<void>;
  /** Rời mọi nhóm trong một transaction: một nhóm bị từ chối thì không rời nhóm nào. */
  abstract leaveAll(
    userId: string,
    assertAllowed: (ledger: GroupLedger, groupName: string) => void,
  ): Promise<void>;
}
