import { Injectable } from '@nestjs/common';
import type { ActivityQuery } from '@keepay/shared';
import {
  computeNetAfterPending,
  computeNetBalances,
  simplifyDebts,
} from '../balances/debt-simplifier';
import { ExpensesService } from '../expenses/expenses.service';
import { GroupsService } from '../groups/groups.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RemindersService } from '../reminders/reminders.service';
import { SettlementsService } from '../settlements/settlements.service';
import { UsersService } from '../users/users.service';
import { toPublicUser } from '../users/users.types';
import { compareDesc, decodeCursor, encodeCursor } from '../../common/paging/cursor';

@Injectable()
export class OverviewService {
  constructor(
    private readonly groups: GroupsService,
    private readonly expenses: ExpensesService,
    private readonly settlements: SettlementsService,
    private readonly users: UsersService,
    private readonly notifications: NotificationsService,
    private readonly reminders: RemindersService,
  ) {}

  /**
   * Lịch sử nhóm: gộp khoản chi và lần trả, mới nhất trước. Mỗi bảng lấy tối đa limit+1
   * dòng sau con trỏ, gộp rồi cắt, nên không bỏ sót dòng nào giữa hai bảng.
   */
  async activity(groupId: string, actorId: string, query: ActivityQuery) {
    await this.groups.requireMember(groupId, actorId);
    const before = decodeCursor(query.cursor);
    const take = query.limit + 1;
    const [expenses, settlements] = await Promise.all([
      this.expenses.pageRaw(groupId, before, take),
      this.settlements.pageRaw(groupId, before, take),
    ]);
    const merged = [
      ...expenses.map((e) => ({
        kind: 'expense' as const,
        id: e.id,
        createdAt: e.createdAt,
        paidById: e.paidById,
        description: e.description,
        amount: e.amount,
        billImageUrl: e.billImageUrl,
      })),
      ...settlements.map((s) => ({
        kind: 'settlement' as const,
        id: s.id,
        createdAt: s.createdAt,
        fromUserId: s.fromUserId,
        toUserId: s.toUserId,
        amount: s.amount,
        status: s.status,
        expenseId: s.expenseId,
      })),
    ].sort(compareDesc);
    const items = merged.slice(0, query.limit);
    const last = items.at(-1);
    const nextCursor = merged.length > query.limit && last ? encodeCursor(last) : null;
    return { items, nextCursor };
  }

  /**
   * Trang chủ: tổng nhận/trả trên mọi nhóm và việc cần làm.
   * Số truy vấn cố định, dù có bao nhiêu nhóm.
   */
  async summary(userId: string) {
    const groups = await this.groups.listForUser(userId);
    const ids = groups.map((g) => g.id);
    const [expenses, settlements, unreadNotifications, reminders] = await Promise.all([
      this.expenses.listForGroups(ids),
      this.settlements.listForGroups(ids),
      this.notifications.countUnread(userId),
      this.reminders.activeFor(userId),
    ]);

    let toReceive = 0;
    let toPay = 0;
    const toPayActions: { groupId: string; toUserId: string; amount: number }[] = [];
    const groupRows = groups.map((g) => {
      const ge = expenses.filter((e) => e.groupId === g.id);
      const gs = settlements.filter((s) => s.groupId === g.id);
      const net = computeNetBalances(
        ge,
        gs.filter((s) => s.status === 'CONFIRMED'),
      );
      const afterPending = computeNetAfterPending(ge, gs);
      const open = afterPending[userId] ?? 0;
      if (open > 0) toReceive += open;
      if (open < 0) toPay -= open;
      for (const d of simplifyDebts(afterPending)) {
        if (d.fromUserId === userId)
          toPayActions.push({ groupId: g.id, toUserId: d.toUserId, amount: d.amount });
      }
      const lastActivity = [...ge, ...gs]
        .map((x) => x.createdAt.getTime())
        .reduce((a, b) => Math.max(a, b), 0);
      return {
        id: g.id,
        name: g.name,
        archived: !!g.archivedAt,
        memberCount: g.memberIds.length,
        expenseCount: ge.length,
        net: net[userId] ?? 0,
        open,
        lastActivityAt: lastActivity ? new Date(lastActivity) : null,
      };
    });

    const pending = settlements.filter((s) => s.status === 'PENDING');
    const sum = (items: typeof pending) => items.reduce((total, s) => total + s.amount, 0);
    const toConfirmRaw = pending.filter((s) => s.toUserId === userId);
    const toConfirm = toConfirmRaw.map((s) => ({
      groupId: s.groupId,
      settlementId: s.id,
      fromUserId: s.fromUserId,
      amount: s.amount,
      expenseId: s.expenseId,
      createdAt: s.createdAt,
    }));

    const nameIds = [
      ...new Set([...toConfirm.map((a) => a.fromUserId), ...toPayActions.map((a) => a.toUserId)]),
    ];
    const people = await this.users.findManyByIds(nameIds);
    const nameOf = (id: string) => people.find((p) => p.id === id)?.displayName ?? '';
    /** Đã báo chuyển sau lần nhắc thì thôi làm nổi, dù còn nợ một phần. */
    const remindedAt = (groupId: string, toUserId: string) => {
      const sentAt = reminders.find(
        (r) => r.groupId === groupId && r.creditorId === toUserId,
      )?.sentAt;
      const answered = settlements.some(
        (s) =>
          s.groupId === groupId &&
          s.fromUserId === userId &&
          s.toUserId === toUserId &&
          !!sentAt &&
          s.createdAt > sentAt,
      );
      return sentAt && !answered ? sentAt : null;
    };
    const groupName = (id: string) => groups.find((g) => g.id === id)?.name ?? '';

    return {
      toReceive,
      toPay,
      pendingOut: sum(pending.filter((s) => s.fromUserId === userId)),
      pendingIn: sum(toConfirmRaw),
      unreadNotifications,
      people: people.map(toPublicUser),
      groups: groupRows,
      actions: {
        toConfirm: toConfirm.map((a) => ({
          ...a,
          fromName: nameOf(a.fromUserId),
          groupName: groupName(a.groupId),
        })),
        toPay: toPayActions.map((a) => ({
          ...a,
          toName: nameOf(a.toUserId),
          remindedAt: remindedAt(a.groupId, a.toUserId),
          groupName: groupName(a.groupId),
        })),
      },
    };
  }
}
