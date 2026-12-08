import type { SettlementStatus } from '@keepay/shared';
import type { PageCursor } from '../expenses/expenses.repository';
import type { NewSettlement, SettlementRecord } from './settlements.types';

export abstract class SettlementsRepository {
  abstract create(groupId: string, data: NewSettlement): Promise<SettlementRecord>;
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
}
