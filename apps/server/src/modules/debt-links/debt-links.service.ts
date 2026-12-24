import { randomBytes } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { bankNameOf, buildVietQrPayload } from '@keepay/shared';
import { BalancesService } from '../balances/balances.service';
import { GroupsService } from '../groups/groups.service';
import { UsersService } from '../users/users.service';
import type { DebtPage } from './debt-page';
import { DebtLinksRepository, type DebtLinkRecord } from './debt-links.repository';

const LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
const TOKEN = /^[\w-]{32}$/;

/**
 * Link web để người nợ xem số tiền và chuyển mà không cần cài app. Chỉ người nhận tiền tạo được,
 * nên trang chỉ lộ số tài khoản của chính người đã gửi link.
 */
@Injectable()
export class DebtLinksService {
  constructor(
    private readonly links: DebtLinksRepository,
    private readonly groups: GroupsService,
    private readonly balances: BalancesService,
    private readonly users: UsersService,
  ) {}

  async create(groupId: string, creditorId: string, debtorId: string): Promise<DebtLinkRecord> {
    if ((await this.owed(groupId, creditorId, debtorId)) === 0)
      throw new ConflictException('Người này không còn khoản nào cần chuyển cho bạn');
    const now = new Date();
    const token = randomBytes(24).toString('base64url');
    const expiresAt = new Date(now.getTime() + LIFETIME_MS);
    return this.links.save({ token, groupId, debtorId, creditorId, expiresAt }, now);
  }

  async list(groupId: string, creditorId: string): Promise<DebtLinkRecord[]> {
    await this.groups.requireMember(groupId, creditorId);
    return this.links.listActive(groupId, creditorId, new Date());
  }

  /** Không đòi còn trong nhóm, để người đã rời vẫn tắt được link của mình. */
  remove(groupId: string, creditorId: string, debtorId: string): Promise<void> {
    return this.links.remove({ groupId, creditorId, debtorId });
  }

  /** Số liệu tính lại mỗi lần mở; null khi link sai, đã tắt, hết hạn hoặc người nhận đã rời nhóm. */
  async page(token: string): Promise<DebtPage | null> {
    const link = TOKEN.test(token) ? await this.links.findByToken(token) : null;
    if (!link || link.expiresAt <= new Date()) return null;
    const { groupId, creditorId, debtorId } = link;
    try {
      const group = await this.groups.requireMember(groupId, creditorId);
      const [amount, people] = await Promise.all([
        this.owed(groupId, creditorId, debtorId),
        this.users.findManyByIds([creditorId, debtorId]),
      ]);
      const nameOf = (id: string) => people.find((p) => p.id === id)?.displayName ?? '';
      // Hết nợ thì không đọc tài khoản, để link cũ không còn lộ gì.
      const bank = amount > 0 ? await this.users.findBankAccount(creditorId) : null;
      return {
        groupName: group.name,
        debtorName: nameOf(debtorId),
        creditorName: nameOf(creditorId),
        amount,
        expiresAt: link.expiresAt,
        bank: bank && {
          name: bankNameOf(bank.bankBin),
          accountNumber: bank.accountNumber,
          accountHolder: bank.accountHolder,
          qrPayload: buildVietQrPayload({
            bankBin: bank.bankBin,
            accountNumber: bank.accountNumber,
            amount,
            message: `KeePay ${group.name}`,
          }),
        },
      };
    } catch (e) {
      if (e instanceof ForbiddenException || e instanceof NotFoundException) return null;
      throw e;
    }
  }

  private async owed(groupId: string, creditorId: string, debtorId: string): Promise<number> {
    const { payable } = await this.balances.getGroupBalances(groupId, creditorId);
    const debt = payable.find((d) => d.fromUserId === debtorId && d.toUserId === creditorId);
    return debt?.amount ?? 0;
  }
}
