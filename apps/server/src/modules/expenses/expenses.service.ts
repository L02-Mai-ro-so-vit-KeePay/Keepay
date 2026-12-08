import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { computeSplitStatuses, type CreateExpenseInput } from '@keepay/shared';
import { GroupsService } from '../groups/groups.service';
import { ExpensesRepository } from './expenses.repository';
import type { ExpenseRecord } from './expenses.types';

/** Kèm trạng thái trả của từng người để client không phải tự tính lại. */
function withPaymentStatus(e: ExpenseRecord) {
  const { splits, progress } = computeSplitStatuses(e, e.settlements);
  return { ...e, splits, progress };
}

@Injectable()
export class ExpensesService {
  constructor(
    private readonly expenses: ExpensesRepository,
    private readonly groups: GroupsService,
  ) {}

  async create(groupId: string, actorId: string, input: CreateExpenseInput) {
    const group = await this.groups.requireMember(groupId, actorId);
    const involved = [input.paidById, ...input.splits.map((s) => s.userId)];
    if (involved.some((id) => !group.memberIds.includes(id))) {
      throw new BadRequestException('Người trả tiền/người chia phải là thành viên của nhóm');
    }
    if (new Set(input.splits.map((s) => s.userId)).size !== input.splits.length) {
      throw new BadRequestException('Danh sách chia bị trùng người');
    }
    return withPaymentStatus(await this.expenses.create(groupId, input));
  }

  async list(groupId: string, actorId: string) {
    await this.groups.requireMember(groupId, actorId);
    const list = await this.expenses.listByGroup(groupId);
    return list.map(withPaymentStatus);
  }

  async get(groupId: string, expenseId: string, actorId: string) {
    await this.groups.requireMember(groupId, actorId);
    const expense = await this.findInGroup(groupId, expenseId);
    if (!expense) throw new NotFoundException('Không tìm thấy khoản chi');
    return withPaymentStatus(expense);
  }

  /** Dùng nội bộ (đã kiểm tra quyền ở tầng gọi). */
  async findInGroup(groupId: string, expenseId: string): Promise<ExpenseRecord | null> {
    const expense = await this.expenses.findById(expenseId);
    return expense && expense.groupId === groupId ? expense : null;
  }

  /** Dùng nội bộ (đã kiểm tra quyền ở tầng gọi). */
  listRaw(groupId: string) {
    return this.expenses.listByGroup(groupId);
  }
}
