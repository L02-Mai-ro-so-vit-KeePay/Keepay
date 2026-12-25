import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { reminderNotice, type CreateReminderInput } from '@keepay/shared';
import { BalancesService } from '../balances/balances.service';
import { ExpensesService } from '../expenses/expenses.service';
import { GroupsService } from '../groups/groups.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RemindersRepository } from './reminders.repository';

const HOUR_MS = 60 * 60 * 1000;
/** Nhắc dồn dập thì người nhận sẽ tắt hết thông báo. */
const COOLDOWN_HOURS = 6;
/** Sau thời gian này thẻ nhắc ở trang chủ trở lại bình thường. */
const HIGHLIGHT_MS = 7 * 24 * HOUR_MS;

/** "Nhắc khéo": người nhận tiền bấm, còn người nợ chỉ thấy lời của KeePay, không thấy ai đã nhắc. */
@Injectable()
export class RemindersService {
  constructor(
    private readonly reminders: RemindersRepository,
    private readonly groups: GroupsService,
    private readonly balances: BalancesService,
    private readonly expenses: ExpensesService,
    private readonly notifications: NotificationsService,
  ) {}

  async send(
    groupId: string,
    creditorId: string,
    { debtorId, expenseId }: CreateReminderInput,
  ): Promise<void> {
    const group = await this.groups.requireMember(groupId, creditorId);
    if (debtorId === creditorId) throw new BadRequestException('Không thể tự nhắc chính mình');
    if (group.archivedAt) throw new ConflictException('Nhóm đã lưu trữ nên không nhắc được');
    const { payable } = await this.balances.getGroupBalances(groupId, creditorId);
    // Luôn nhắc đúng số ở tab Công nợ, để thông báo, thẻ trang chủ và màn trả tiền cùng một con số.
    const amount =
      payable.find((d) => d.fromUserId === debtorId && d.toUserId === creditorId)?.amount ?? 0;
    let expense: { id: string; description: string } | null = null;
    if (expenseId) {
      const found = await this.expenses.findInGroup(groupId, expenseId);
      if (!found || found.paidById !== creditorId)
        throw new NotFoundException('Không tìm thấy khoản chi bạn đã trả');
      const share = found.splits.find((s) => s.userId === debtorId)?.amount ?? 0;
      const paid = found.settlements
        .filter((s) => s.fromUserId === debtorId && s.status !== 'REJECTED')
        .reduce((sum, s) => sum + s.amount, 0);
      // Nợ còn gồm khoản khác thì nêu tên một khoản chi sẽ sai số tiền.
      if (share - paid === amount) expense = found;
    }
    if (amount <= 0) throw new ConflictException('Người này không còn khoản nào cần chuyển');

    const now = new Date();
    const notAfter = new Date(now.getTime() - COOLDOWN_HOURS * HOUR_MS);
    if (!(await this.reminders.claim({ groupId, debtorId, creditorId }, now, notAfter)))
      throw new ConflictException(
        `KeePay vừa nhắc người này rồi. Mỗi lần nhắc cách nhau ${COOLDOWN_HOURS} giờ.`,
      );
    // Không kèm id người nhắc trong data, vì app người nợ đọc được.
    void this.notifications.notifyEach([
      {
        userId: debtorId,
        notice: {
          ...reminderNotice({ amount, groupName: group.name, expense: expense?.description }),
          data: { type: 'reminder', groupId, ...(expense ? { expenseId: expense.id } : {}) },
        },
      },
    ]);
  }

  /** Các lần nhắc còn mới, để trang chủ của người nợ làm nổi đúng khoản được nhắc. */
  activeFor(debtorId: string) {
    return this.reminders.listForDebtor(debtorId, new Date(Date.now() - HIGHLIGHT_MS));
  }
}
