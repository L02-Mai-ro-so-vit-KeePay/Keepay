import { Injectable } from '@nestjs/common';
import { ExpensesService } from '../expenses/expenses.service';
import { GroupsService } from '../groups/groups.service';
import { SettlementsService } from '../settlements/settlements.service';
import { computeNetAfterPending, computeNetBalances, simplifyDebts } from './debt-simplifier';

@Injectable()
export class BalancesService {
  constructor(
    private readonly groups: GroupsService,
    private readonly expenses: ExpensesService,
    private readonly settlements: SettlementsService,
  ) {}

  async getGroupBalances(groupId: string, actorId: string) {
    const group = await this.groups.requireMember(groupId, actorId);
    const [expenses, settlements] = await Promise.all([
      this.expenses.listRaw(groupId),
      this.settlements.listRaw(groupId),
    ]);
    // Lần trả chỉ trừ nợ khi người nhận đã xác nhận; lần đang chờ trả riêng để hiện "chờ xác nhận".
    const confirmed = settlements.filter((s) => s.status === 'CONFIRMED');
    const net = computeNetBalances(expenses, confirmed);
    for (const id of group.memberIds) net[id] ??= 0;
    const pending = settlements
      .filter((s) => s.status === 'PENDING')
      .map(({ id, fromUserId, toUserId, amount, expenseId, createdAt }) => ({
        id,
        fromUserId,
        toUserId,
        amount,
        expenseId,
        createdAt,
      }));
    const payable = simplifyDebts(computeNetAfterPending(expenses, settlements));
    return { net, debts: simplifyDebts(net), payable, pending };
  }
}
