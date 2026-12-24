import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  computeSplitStatuses,
  formatCurrency,
  isExpenseLocked,
  type CreateExpenseInput,
} from '@keepay/shared';
import { GroupsService } from '../groups/groups.service';
import type { GroupRecord } from '../groups/groups.types';
import { NotificationsService } from '../notifications/notifications.service';
import { UsersService } from '../users/users.service';
import type { PageCursor } from '../../common/paging/cursor';
import { ExpensesRepository } from './expenses.repository';
import type { ExpenseRecord } from './expenses.types';

/** Kèm trạng thái trả của từng người để client không phải tự tính lại. */
function withPaymentStatus(e: ExpenseRecord) {
  const { splits, progress } = computeSplitStatuses(e, e.settlements);
  return { ...e, splits, progress };
}

type ShareSource = Pick<ExpenseRecord, 'paidById' | 'splits'>;

/** Phần phải trả lại cho người trả hộ; chính họ thì không nợ ai. */
function owedBy(e: ShareSource, userId: string): number {
  if (e.paidById === userId) return 0;
  return e.splits.find((s) => s.userId === userId)?.amount ?? 0;
}

function assertMembersAndSplits(memberIds: string[], input: CreateExpenseInput) {
  const involved = [input.paidById, ...input.splits.map((s) => s.userId)];
  if (involved.some((id) => !memberIds.includes(id))) {
    throw new BadRequestException('Người trả tiền/người chia phải là thành viên của nhóm');
  }
  if (new Set(input.splits.map((s) => s.userId)).size !== input.splits.length) {
    throw new BadRequestException('Danh sách chia bị trùng người');
  }
}

/**
 * Chỉ người trả hộ được đổi khoản chi, và chỉ khi chưa có tiền trả gắn với nó. Khoản có người đã rời
 * nhóm cũng khoá, vì đổi nó sẽ làm người không còn trong nhóm có nợ trở lại.
 */
function assertEditable(e: ExpenseRecord, actorId: string, memberIds: string[]) {
  if (e.paidById !== actorId)
    throw new ForbiddenException('Chỉ người đã trả tiền mới được sửa hoặc xoá khoản chi');
  if (isExpenseLocked(e.settlements))
    throw new ConflictException(
      'Đã có người báo chuyển hoặc đã trả khoản này nên không sửa, xoá được nữa',
    );
  if (e.splits.some((s) => !memberIds.includes(s.userId)))
    throw new ConflictException('Có người trong khoản này đã rời nhóm nên không sửa, xoá được nữa');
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
    const expense = await this.expenses.create(groupId, input, (memberIds) =>
      assertMembersAndSplits(memberIds, input),
    );
    void this.notifyDebtors(group, expense, actorId);
    return withPaymentStatus(expense);
  }

  async update(groupId: string, expenseId: string, actorId: string, input: CreateExpenseInput) {
    const group = await this.groups.requireMember(groupId, actorId);
    let before: ExpenseRecord | undefined;
    const updated = await this.expenses.update(groupId, expenseId, input, (current, memberIds) => {
      assertMembersAndSplits(memberIds, input);
      assertEditable(current, actorId, memberIds);
      before = current;
    });
    if (!updated || !before) throw new NotFoundException('Không tìm thấy khoản chi');
    void this.notifyChanged(group, before, updated, actorId);
    return withPaymentStatus(updated);
  }

  async remove(groupId: string, expenseId: string, actorId: string): Promise<void> {
    const group = await this.groups.requireMember(groupId, actorId);
    const removed = await this.expenses.remove(groupId, expenseId, (current, memberIds) =>
      assertEditable(current, actorId, memberIds),
    );
    if (!removed) throw new NotFoundException('Không tìm thấy khoản chi');
    void this.notifyChanged(group, removed, null, actorId);
  }

  /** Chỉ báo cho người có phần phải trả thay đổi; `after` null nghĩa là khoản chi đã bị xoá. */
  private async notifyChanged(
    group: GroupRecord,
    before: ExpenseRecord,
    after: ExpenseRecord | null,
    actorId: string,
  ) {
    const affected = group.memberIds.filter((id) => {
      const was = owedBy(before, id);
      const now = after ? owedBy(after, id) : 0;
      const newPayee = !!after && now > 0 && after.paidById !== before.paidById;
      return id !== actorId && (was !== now || newPayee);
    });
    if (affected.length === 0) return;
    const [actor] = await this.users.findManyByIds([actorId]);
    const did = `${actor?.displayName ?? 'Ai đó'} đã ${after ? 'sửa' : 'xoá'} "${(after ?? before).description}"`;
    await this.notifications.notifyEach(
      affected.map((userId) => {
        const now = after ? owedBy(after, userId) : 0;
        return {
          userId,
          notice: {
            title: group.name,
            body:
              now > 0
                ? `${did}. Phần của bạn: ${formatCurrency(now)}`
                : `${did}. Bạn không cần trả khoản này nữa`,
            data: {
              type: 'expense',
              groupId: group.id,
              ...(after ? { expenseId: after.id } : {}),
            },
          },
        };
      }),
    );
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
