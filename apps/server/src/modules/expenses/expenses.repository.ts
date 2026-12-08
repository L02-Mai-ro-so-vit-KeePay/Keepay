import type { CreateExpenseInput } from '@keepay/shared';
import type { ExpenseRecord } from './expenses.types';

/** Vị trí trong danh sách xếp theo (createdAt, id) giảm dần. */
export interface PageCursor {
  createdAt: Date;
  id: string;
}

export abstract class ExpensesRepository {
  abstract create(groupId: string, data: CreateExpenseInput): Promise<ExpenseRecord>;
  abstract listByGroup(groupId: string): Promise<ExpenseRecord[]>;
  abstract findById(id: string): Promise<ExpenseRecord | null>;
  /** Các khoản đứng SAU `before` (cũ hơn), tối đa `take`. */
  abstract pageByGroup(
    groupId: string,
    before: PageCursor | null,
    take: number,
  ): Promise<ExpenseRecord[]>;
  /** Một truy vấn cho nhiều nhóm (trang chủ), tránh N+1. */
  abstract listByGroups(groupIds: string[]): Promise<ExpenseRecord[]>;
}
