import type { CreateExpenseInput } from '@keepay/shared';
import type { ExpenseRecord } from './expenses.types';

/** Vị trí trong danh sách xếp theo (createdAt, id) giảm dần. */
export interface PageCursor {
  createdAt: Date;
  id: string;
}

export abstract class ExpensesRepository {
  /**
   * Tạo khoản chi sau khi `assertAllowed` duyệt thành viên hiện tại (ném lỗi để từ chối), tuần tự với
   * việc rời nhóm để người vừa rời không bị ghi nợ.
   */
  abstract create(
    groupId: string,
    data: CreateExpenseInput,
    assertAllowed: (memberIds: string[]) => void,
  ): Promise<ExpenseRecord>;
  /**
   * Thay toàn bộ nội dung khoản chi sau khi `assertAllowed` duyệt bản hiện tại (ném lỗi để từ chối).
   * Đọc, kiểm tra và ghi phải tuần tự theo nhóm cùng với việc tạo lần trả, để không sửa khoản chi
   * vừa có người báo chuyển. Trả về null nếu không có khoản chi trong nhóm.
   */
  abstract update(
    groupId: string,
    id: string,
    data: CreateExpenseInput,
    assertAllowed: (current: ExpenseRecord, memberIds: string[]) => void,
  ): Promise<ExpenseRecord | null>;
  /** Xoá với cùng ràng buộc như `update`; trả về bản vừa xoá, hoặc null nếu không có. */
  abstract remove(
    groupId: string,
    id: string,
    assertAllowed: (current: ExpenseRecord, memberIds: string[]) => void,
  ): Promise<ExpenseRecord | null>;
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
