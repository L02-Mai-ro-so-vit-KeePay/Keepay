import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  buildVietQrPayload,
  formatCurrency,
  type CreateSettlementInput,
  type PaymentQrInput,
} from '@keepay/shared';
import { computeNetAfterPending } from '../balances/debt-simplifier';
import type { PageCursor } from '../expenses/expenses.repository';
import { ExpensesService } from '../expenses/expenses.service';
import { GroupsService } from '../groups/groups.service';
import { NotificationsService } from '../notifications/notifications.service';
import { UsersService } from '../users/users.service';
import { SettlementsRepository } from './settlements.repository';
import type { GroupLedger, SettlementRecord } from './settlements.types';

/** Chặn trả trùng: không cho trả quá số còn nợ sau khi trừ cả các lần chuyển đang chờ. */
function assertWithinDebt(
  { expenses, settlements }: Pick<GroupLedger, 'expenses' | 'settlements'>,
  fromUserId: string,
  amount: number,
) {
  const owed = Math.max(0, -(computeNetAfterPending(expenses, settlements)[fromUserId] ?? 0));
  if (amount <= owed) return;
  throw new ConflictException(
    owed === 0
      ? 'Không còn khoản nào cần trả: đã trả đủ hoặc đang chờ xác nhận'
      : `Chỉ còn ${formatCurrency(owed)} cần trả, tính cả các lần chuyển đang chờ xác nhận`,
  );
}

function assertBothMembers(memberIds: string[], input: CreateSettlementInput) {
  if (![input.fromUserId, input.toUserId].every((id) => memberIds.includes(id)))
    throw new BadRequestException('Hai bên phải là thành viên của nhóm');
}

@Injectable()
export class SettlementsService {
  constructor(
    private readonly settlements: SettlementsRepository,
    private readonly groups: GroupsService,
    private readonly users: UsersService,
    private readonly expenses: ExpensesService,
    private readonly notifications: NotificationsService,
  ) {}

  /**
   * Ghi nhận "from đã trả to". Người trả báo -> PENDING, chờ người nhận xác nhận;
   * người nhận tự ghi -> CONFIRMED luôn (họ là người biết chắc đã nhận tiền).
   */
  async create(groupId: string, actorId: string, input: CreateSettlementInput) {
    const group = await this.groups.requireMember(groupId, actorId);
    if (input.fromUserId === input.toUserId)
      throw new BadRequestException('Không thể tự thanh toán cho mình');
    assertBothMembers(group.memberIds, input);
    if (actorId !== input.fromUserId && actorId !== input.toUserId) {
      throw new ForbiddenException('Chỉ người trả hoặc người nhận mới được ghi nhận thanh toán');
    }
    const confirmedByRecipient = actorId === input.toUserId;
    const data = {
      fromUserId: input.fromUserId,
      toUserId: input.toUserId,
      amount: input.amount,
      expenseId: input.expenseId ?? null,
      status: confirmedByRecipient ? ('CONFIRMED' as const) : ('PENDING' as const),
      respondedAt: confirmedByRecipient ? new Date() : null,
    };
    const created = await this.settlements.create(groupId, data, (ledger) => {
      assertBothMembers(ledger.memberIds, input);
      if (input.expenseId) {
        const expense = ledger.expenses.find((e) => e.id === input.expenseId);
        if (!expense || expense.paidById !== input.toUserId)
          throw new BadRequestException('Khoản chi không khớp với người nhận tiền');
      }
      assertWithinDebt(ledger, input.fromUserId, input.amount);
    });
    void this.notifyOther(created, actorId);
    return created;
  }

  confirm(groupId: string, settlementId: string, actorId: string) {
    return this.respond(groupId, settlementId, actorId, 'CONFIRMED');
  }

  reject(groupId: string, settlementId: string, actorId: string) {
    return this.respond(groupId, settlementId, actorId, 'REJECTED');
  }

  /** Chỉ người nhận tiền được xác nhận/từ chối, và chỉ khi lần trả còn đang chờ. */
  private async respond(
    groupId: string,
    settlementId: string,
    actorId: string,
    status: 'CONFIRMED' | 'REJECTED',
  ): Promise<SettlementRecord> {
    await this.groups.requireMember(groupId, actorId);
    const settlement = await this.settlements.findById(settlementId);
    if (!settlement || settlement.groupId !== groupId)
      throw new NotFoundException('Không tìm thấy lần thanh toán');
    if (settlement.toUserId !== actorId)
      throw new ForbiddenException('Chỉ người nhận tiền mới được xác nhận');
    const updated = await this.settlements.respond(settlementId, status, new Date());
    if (!updated) throw new ConflictException('Lần thanh toán này đã được xử lý');
    void this.notifyOther(updated, actorId);
    return updated;
  }

  /** Người trả bấm nhầm: xoá hẳn lần báo, vì chưa ai xác nhận nên không cần giữ trong lịch sử. */
  async cancel(groupId: string, settlementId: string, actorId: string): Promise<void> {
    await this.groups.requireMember(groupId, actorId);
    const settlement = await this.settlements.findById(settlementId);
    if (!settlement || settlement.groupId !== groupId)
      throw new NotFoundException('Không tìm thấy lần thanh toán');
    if (settlement.fromUserId !== actorId)
      throw new ForbiddenException('Chỉ người báo chuyển mới được huỷ');
    if (!(await this.settlements.removePending(settlementId)))
      throw new ConflictException(
        'Người nhận đã trả lời lần báo chuyển này nên không huỷ được nữa',
      );
    void this.notifyCancelled(settlement);
  }

  /** Không kèm settlementId vì lần trả đã bị xoá. */
  private async notifyCancelled(s: SettlementRecord) {
    const [sender] = await this.users.findManyByIds([s.fromUserId]);
    await this.notifications.notifyEach([
      {
        userId: s.toUserId,
        notice: {
          title: 'Đã huỷ báo chuyển',
          body: `${sender?.displayName ?? 'Ai đó'} báo nhầm, chưa chuyển ${formatCurrency(s.amount)} cho bạn`,
          data: {
            type: 'settlement',
            groupId: s.groupId,
            ...(s.expenseId ? { expenseId: s.expenseId } : {}),
          },
        },
      },
    ]);
  }

  /** Báo cho bên còn lại: người nhận khi có lần trả chờ xác nhận, người trả khi có kết quả. */
  private async notifyOther(s: SettlementRecord, actorId: string) {
    const otherId = actorId === s.toUserId ? s.fromUserId : s.toUserId;
    const [actor] = await this.users.findManyByIds([actorId]);
    const name = actor?.displayName ?? 'Ai đó';
    const amount = formatCurrency(s.amount);
    const text = {
      PENDING: { title: 'Xác nhận đã nhận tiền?', body: `${name} báo đã chuyển cho bạn ${amount}` },
      CONFIRMED: { title: 'Đã xác nhận', body: `${name} đã xác nhận nhận ${amount} từ bạn` },
      REJECTED: {
        title: 'Chưa nhận được tiền',
        body: `${name} chưa nhận được ${amount} bạn báo đã chuyển`,
      },
    }[s.status];
    await this.notifications.notifyEach([
      {
        userId: otherId,
        notice: {
          ...text,
          data: {
            type: 'settlement',
            groupId: s.groupId,
            settlementId: s.id,
            ...(s.expenseId ? { expenseId: s.expenseId } : {}),
          },
        },
      },
    ]);
  }

  /** Sinh payload VietQR để `from` chuyển tiền cho `to` (dùng tài khoản ngân hàng của `to`). */
  async paymentQr(groupId: string, actorId: string, input: PaymentQrInput) {
    const group = await this.groups.requireMember(groupId, actorId);
    const fromUserId = input.fromUserId ?? actorId;
    if (fromUserId !== actorId) throw new ForbiddenException('Chỉ tạo QR cho chính mình');
    if (!group.memberIds.includes(input.toUserId))
      throw new BadRequestException('Người nhận không thuộc nhóm');
    if (input.toUserId === fromUserId)
      throw new BadRequestException('Không thể tự thanh toán cho mình');

    const [expenses, settlements] = await Promise.all([
      this.expenses.listRaw(groupId),
      this.settlements.listByGroup(groupId),
    ]);
    assertWithinDebt({ expenses, settlements }, fromUserId, input.amount);

    const bank = await this.users.findBankAccount(input.toUserId);
    if (!bank)
      throw new UnprocessableEntityException('Người nhận chưa cấu hình tài khoản ngân hàng');

    const payload = buildVietQrPayload({
      bankBin: bank.bankBin,
      accountNumber: bank.accountNumber,
      amount: input.amount,
      message: `KeePay ${group.name}`,
    });
    // Số tài khoản chỉ trả cho thành viên cùng nhóm, để chuyển khoản tay khi không quét được QR.
    return {
      payload,
      amount: input.amount,
      recipient: {
        userId: bank.userId,
        accountHolder: bank.accountHolder,
        bankBin: bank.bankBin,
        accountNumber: bank.accountNumber,
      },
    };
  }

  listRaw(groupId: string) {
    return this.settlements.listByGroup(groupId);
  }

  /** Dùng nội bộ (đã kiểm tra quyền ở tầng gọi). */
  pageRaw(groupId: string, before: PageCursor | null, take: number) {
    return this.settlements.pageByGroup(groupId, before, take);
  }

  /** Dùng nội bộ: `groupIds` phải là nhóm người gọi đang là thành viên. */
  listForGroups(groupIds: string[]) {
    return this.settlements.listByGroups(groupIds);
  }
}
