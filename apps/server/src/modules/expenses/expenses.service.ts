import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { computeSplitStatuses, formatCurrency, type CreateExpenseInput } from '@keepay/shared';
import { GroupsService } from '../groups/groups.service';
import type { GroupRecord } from '../groups/groups.types';
import { NotificationsService } from '../notifications/notifications.service';
import { UsersService } from '../users/users.service';
import { ExpensesRepository, type PageCursor } from './expenses.repository';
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
    private readonly users: UsersService,
    private readonly notifications: NotificationsService,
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
    const expense = await this.expenses.create(groupId, input);
    void this.notifyDebtors(group, expense, actorId);
    return withPaymentStatus(expense);
  }

  /** Báo cho từng người có phần phải trả (trừ người trả hộ và người vừa ghi). */
  private async notifyDebtors(group: GroupRecord, e: ExpenseRecord, actorId: string) {
    const debtors = e.splits.filter(
      (s) => s.amount > 0 && s.userId !== e.paidById && s.userId !== actorId,
    );
    if (debtors.length === 0) return;
    const [payer] = await this.users.findManyByIds([e.paidById]);
    const payerName = payer?.displayName ?? 'Ai đó';
    await this.notifications.notifyEach(
      debtors.map((s) => ({
        userId: s.userId,
        notice: {
          title: group.name,
          body: `${payerName} đã trả "${e.description}". Phần của bạn: ${formatCurrency(s.amount)}`,
          data: { type: 'expense', groupId: group.id, expenseId: e.id },
        },
      })),
    );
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

  /** Dùng nội bộ (đã kiểm tra quyền ở tầng gọi). */
  pageRaw(groupId: string, before: PageCursor | null, take: number) {
    return this.expenses.pageByGroup(groupId, before, take);
  }

  /** Dùng nội bộ: `groupIds` phải là nhóm người gọi đang là thành viên. */
  listForGroups(groupIds: string[]) {
    return this.expenses.listByGroups(groupIds);
  }
}
