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
import type { PageCursor } from '../expenses/expenses.repository';
import { ExpensesService } from '../expenses/expenses.service';
import { GroupsService } from '../groups/groups.service';
import { NotificationsService } from '../notifications/notifications.service';
import { UsersService } from '../users/users.service';
import { SettlementsRepository } from './settlements.repository';
import type { SettlementRecord } from './settlements.types';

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
    if (![input.fromUserId, input.toUserId].every((id) => group.memberIds.includes(id))) {
      throw new BadRequestException('Hai bên phải là thành viên của nhóm');
    }
    if (actorId !== input.fromUserId && actorId !== input.toUserId) {
      throw new ForbiddenException('Chỉ người trả hoặc người nhận mới được ghi nhận thanh toán');
    }
    if (input.expenseId) {
      const expense = await this.expenses.findInGroup(groupId, input.expenseId);
      if (!expense || expense.paidById !== input.toUserId)
        throw new BadRequestException('Khoản chi không khớp với người nhận tiền');
    }
    const confirmedByRecipient = actorId === input.toUserId;
    const created = await this.settlements.create(groupId, {
      fromUserId: input.fromUserId,
      toUserId: input.toUserId,
      amount: input.amount,
      expenseId: input.expenseId ?? null,
      status: confirmedByRecipient ? 'CONFIRMED' : 'PENDING',
      respondedAt: confirmedByRecipient ? new Date() : null,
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
