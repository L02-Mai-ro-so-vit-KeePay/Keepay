import type { SettlementStatus } from '@keepay/shared';
import type { PageCursor } from '../expenses/expenses.repository';
import type { GroupLedger, NewSettlement, SettlementRecord } from './settlements.types';

export abstract class SettlementsRepository {
  /**
   * Tạo lần trả sau khi `assertAllowed` duyệt sổ hiện tại của nhóm (ném lỗi để từ chối).
   * Đọc, kiểm tra và ghi phải tuần tự theo nhóm, để hai lần báo chuyển cùng lúc không cùng lọt
   * và khoản chi không bị sửa hay xoá giữa chừng.
   */
  abstract create(
    groupId: string,
    data: NewSettlement,
    assertAllowed: (ledger: GroupLedger) => void,
  ): Promise<SettlementRecord>;
  abstract findById(id: string): Promise<SettlementRecord | null>;
  abstract listByGroup(groupId: string): Promise<SettlementRecord[]>;
  abstract pageByGroup(
    groupId: string,
    before: PageCursor | null,
    take: number,
  ): Promise<SettlementRecord[]>;
  abstract listByGroups(groupIds: string[]): Promise<SettlementRecord[]>;
  /**
   * Chuyển PENDING -> `status` bằng một câu lệnh có điều kiện, để hai lần bấm cùng lúc
   * không thể cùng thành công. Trả về null nếu bản ghi không còn PENDING.
   */
  abstract respond(
    id: string,
    status: Exclude<SettlementStatus, 'PENDING'>,
    at: Date,
  ): Promise<SettlementRecord | null>;
  /**
   * Xoá lần trả nếu còn PENDING, cũng bằng một câu lệnh có điều kiện để không huỷ mất lần vừa được
   * xác nhận. Trả về false nếu bản ghi không còn PENDING.
   */
  abstract removePending(id: string): Promise<boolean>;
}
