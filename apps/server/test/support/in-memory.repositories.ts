import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { BankAccountInput, CreateExpenseInput, SettlementStatus } from '@keepay/shared';
import { assertNotArchived } from '../../src/prisma/lock-group';
import type { PageCursor } from '../../src/common/paging/cursor';
import {
  DebtLinksRepository,
  type DebtLinkKey,
  type DebtLinkRecord,
} from '../../src/modules/debt-links/debt-links.repository';
import {
  RemindersRepository,
  type ReminderKey,
} from '../../src/modules/reminders/reminders.repository';
import { ExpensesRepository } from '../../src/modules/expenses/expenses.repository';
import { FriendsRepository } from '../../src/modules/friends/friends.repository';
import { toFriend, type RequestOutcome } from '../../src/modules/friends/friends.types';
import type { ExpenseRecord } from '../../src/modules/expenses/expenses.types';
import { GroupsRepository } from '../../src/modules/groups/groups.repository';
import type { GroupRecord } from '../../src/modules/groups/groups.types';
import { SettlementsRepository } from '../../src/modules/settlements/settlements.repository';
import type {
  GroupLedger,
  NewSettlement,
  SettlementRecord,
} from '../../src/modules/settlements/settlements.types';
import {
  NotificationsRepository,
  type NewNotification,
  type NotificationRecord,
} from '../../src/modules/notifications/notifications.repository';
import { PushSender, type PushMessage } from '../../src/modules/notifications/push-sender';
import { PushTokensRepository } from '../../src/modules/notifications/push-tokens.repository';
import {
  EmailCodesRepository,
  type EmailCodePurpose,
  type EmailCodeRecord,
} from '../../src/modules/auth/email-codes.repository';
import { GoogleVerifier, type GoogleIdentity } from '../../src/modules/auth/google-verifier';
import { MailSender, type MailMessage } from '../../src/modules/mail/mail-sender';
import { deletedIdentity } from '../../src/modules/users/deleted-user';
import { FileStorage, type FileFolder } from '../../src/modules/uploads/file-storage';
import { UsersRepository } from '../../src/modules/users/users.repository';
import {
  toPublicUser,
  type BankAccountRecord,
  type NewUser,
  type ProfileChanges,
  type UserRecord,
} from '../../src/modules/users/users.types';

let counter = 0;

/** Cùng thứ tự với ORDER BY createdAt DESC, id DESC của Prisma. */
const byNewest = (a: PageCursor, b: PageCursor) =>
  b.createdAt.getTime() - a.createdAt.getTime() || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0);
const after = (before: PageCursor | null) => (x: PageCursor) =>
  !before ||
  x.createdAt < before.createdAt ||
  (x.createdAt.getTime() === before.createdAt.getTime() && x.id < before.id);
const nextId = (p: string) => `${p}_${++counter}`;

/** Expense cần đọc settlement gắn với nó (như include của Prisma), nên hai repo dùng chung kho này. */
const settlementStore: SettlementRecord[] = [];
/** Ngược lại, tạo lần trả cần đọc khoản chi của nhóm. */
const expenseStore: ExpenseRecord[] = [];
const groupStore: GroupRecord[] = [];
const memberIdsOf = (groupId: string) => groupStore.find((g) => g.id === groupId)?.memberIds ?? [];
const assertOpen = (groupId: string) => assertNotArchived(groupStore.find((g) => g.id === groupId));
const ledgerOf = (groupId: string): GroupLedger => ({
  memberIds: memberIdsOf(groupId),
  expenses: expenseStore.filter((e) => e.groupId === groupId),
  settlements: settlementStore.filter((s) => s.groupId === groupId),
});

/** Repository in-memory: dùng cho test không cần DB. Team mới có thể copy mẫu này cho module của mình. */
@Injectable()
export class InMemoryUsersRepository extends UsersRepository {
  users: UserRecord[] = [];
  banks: BankAccountRecord[] = [];
  async create(data: NewUser) {
    const id = nextId('user');
    const u: UserRecord = {
      id,
      email: null,
      googleId: null,
      ...data,
      inviteCode: `INV${String(counter).padStart(5, '0')}`,
      notificationsEnabled: true,
      avatarUrl: null,
      tokenVersion: 0,
      deletedAt: null,
      createdAt: new Date(),
    };
    this.users.push(u);
    return u;
  }
  async findByPhone(phone: string) {
    return this.users.find((u) => u.phone === phone) ?? null;
  }
  async findByGoogleId(googleId: string) {
    return this.users.find((u) => u.googleId === googleId) ?? null;
  }
  async linkGoogle(userId: string, googleId: string) {
    Object.assign(
      this.users.find((x) => x.id === userId)!,
      { googleId },
    );
  }
  async findByEmail(email: string) {
    return this.users.find((u) => u.email === email) ?? null;
  }
  async findByInviteCode(code: string) {
    return this.users.find((u) => u.inviteCode === code) ?? null;
  }
  async findById(id: string) {
    return this.users.find((u) => u.id === id) ?? null;
  }
  async findManyByIds(ids: string[]) {
    return this.users.filter((u) => ids.includes(u.id));
  }
  async upsertBankAccount(userId: string, data: BankAccountInput) {
    this.banks = this.banks.filter((b) => b.userId !== userId);
    const rec = { userId, ...data };
    this.banks.push(rec);
    return rec;
  }
  async findBankAccount(userId: string) {
    return this.banks.find((b) => b.userId === userId) ?? null;
  }
  async updateSettings(userId: string, data: { notificationsEnabled: boolean }) {
    const u = this.users.find((x) => x.id === userId);
    if (u) u.notificationsEnabled = data.notificationsEnabled;
  }
  async update(userId: string, data: ProfileChanges) {
    Object.assign(
      this.users.find((x) => x.id === userId)!,
      data,
    );
  }
  async setEmail(userId: string, email: string) {
    if (this.users.some((u) => u.email === email && u.id !== userId)) return false;
    Object.assign(
      this.users.find((x) => x.id === userId)!,
      { email },
    );
    return true;
  }
  async setPassword(userId: string, passwordHash: string) {
    const u = this.users.find((x) => x.id === userId)!;
    return Object.assign(u, { passwordHash, tokenVersion: u.tokenVersion + 1 });
  }
  async anonymize(userId: string) {
    const u = this.users.find((x) => x.id === userId)!;
    Object.assign(u, deletedIdentity(userId), { tokenVersion: u.tokenVersion + 1 });
    this.banks = this.banks.filter((b) => b.userId !== userId);
  }
}

@Injectable()
export class InMemoryGroupsRepository extends GroupsRepository {
  groups = groupStore;
  async create(data: { name: string; createdById: string; memberIds: string[] }) {
    const g = { id: nextId('group'), ...data, formerMemberIds: [], archivedAt: null };
    this.groups.push(g);
    return g;
  }
  async findById(id: string) {
    return this.groups.find((g) => g.id === id) ?? null;
  }
  async listForUser(userId: string) {
    return this.groups.filter((g) => g.memberIds.includes(userId));
  }
  async archive(groupId: string, assertAllowed: (ledger: GroupLedger) => void) {
    assertAllowed(ledgerOf(groupId));
    this.groups.find((g) => g.id === groupId)!.archivedAt ??= new Date();
  }
  async unarchive(groupId: string) {
    this.groups.find((g) => g.id === groupId)!.archivedAt = null;
  }
  async addMember(groupId: string, userId: string) {
    assertOpen(groupId);
    const g = this.groups.find((x) => x.id === groupId);
    if (!g || g.memberIds.includes(userId)) return;
    g.memberIds.push(userId);
    g.formerMemberIds = g.formerMemberIds.filter((id) => id !== userId);
  }
  async rename(groupId: string, name: string) {
    const g = this.groups.find((x) => x.id === groupId);
    if (g) g.name = name;
  }
  async leave(groupId: string, userId: string, assertAllowed: (ledger: GroupLedger) => void) {
    assertAllowed(ledgerOf(groupId));
    const g = this.groups.find((x) => x.id === groupId);
    if (!g) return;
    g.memberIds = g.memberIds.filter((id) => id !== userId);
    g.formerMemberIds.push(userId);
  }
  async leaveAll(userId: string, assertAllowed: (ledger: GroupLedger, groupName: string) => void) {
    const mine = this.groups.filter((g) => g.memberIds.includes(userId));
    for (const g of mine) assertAllowed(ledgerOf(g.id), g.name);
    for (const g of mine) await this.leave(g.id, userId, () => {});
  }
}

@Injectable()
export class InMemoryExpensesRepository extends ExpensesRepository {
  items = expenseStore;
  async create(
    groupId: string,
    data: CreateExpenseInput,
    assertAllowed: (memberIds: string[]) => void,
  ) {
    assertOpen(groupId);
    assertAllowed(memberIdsOf(groupId));
    const e: ExpenseRecord = {
      id: nextId('expense'),
      groupId,
      paidById: data.paidById,
      description: data.description,
      amount: data.amount,
      billImageUrl: data.billImageUrl ?? null,
      splits: data.splits,
      settlements: [],
      createdAt: new Date(),
    };
    this.items.push(e);
    return e;
  }
  async update(
    groupId: string,
    id: string,
    data: CreateExpenseInput,
    assertAllowed: (current: ExpenseRecord, memberIds: string[]) => void,
  ) {
    const i = this.items.findIndex((e) => e.id === id && e.groupId === groupId);
    if (i < 0) return null;
    assertOpen(groupId);
    assertAllowed(this.withSettlements(this.items[i]!), memberIdsOf(groupId));
    this.items[i] = {
      ...this.items[i]!,
      paidById: data.paidById,
      description: data.description,
      amount: data.amount,
      billImageUrl: data.billImageUrl ?? null,
      splits: data.splits,
    };
    return this.withSettlements(this.items[i]!);
  }
  async remove(
    groupId: string,
    id: string,
    assertAllowed: (current: ExpenseRecord, memberIds: string[]) => void,
  ) {
    const i = this.items.findIndex((e) => e.id === id && e.groupId === groupId);
    if (i < 0) return null;
    assertOpen(groupId);
    const current = this.withSettlements(this.items[i]!);
    assertAllowed(current, memberIdsOf(groupId));
    this.items.splice(i, 1);
    // Như onDelete: SetNull của Prisma.
    for (const s of settlementStore) if (s.expenseId === id) s.expenseId = null;
    return current;
  }
  private withSettlements(e: ExpenseRecord): ExpenseRecord {
    const settlements = settlementStore
      .filter((s) => s.expenseId === e.id)
      .map(({ id, fromUserId, toUserId, amount, status, createdAt }) => ({
        id,
        fromUserId,
        toUserId,
        amount,
        status,
        createdAt,
      }));
    return { ...e, settlements };
  }
  async listByGroup(groupId: string) {
    return this.items
      .filter((e) => e.groupId === groupId)
      .reverse()
      .map((e) => this.withSettlements(e));
  }
  async findById(id: string) {
    const e = this.items.find((x) => x.id === id);
    return e ? this.withSettlements(e) : null;
  }
  async pageByGroup(groupId: string, before: PageCursor | null, take: number) {
    return this.items
      .filter((e) => e.groupId === groupId)
      .filter(after(before))
      .sort(byNewest)
      .slice(0, take)
      .map((e) => this.withSettlements(e));
  }
  async listByGroups(groupIds: string[]) {
    return this.items
      .filter((e) => groupIds.includes(e.groupId))
      .map((e) => this.withSettlements(e));
  }
}

@Injectable()
export class InMemorySettlementsRepository extends SettlementsRepository {
  items = settlementStore;
  async create(groupId: string, data: NewSettlement, assertAllowed: (ledger: GroupLedger) => void) {
    assertOpen(groupId);
    assertAllowed(ledgerOf(groupId));
    const s: SettlementRecord = {
      id: nextId('settlement'),
      groupId,
      createdAt: new Date(),
      ...data,
    };
    this.items.push(s);
    return { ...s };
  }
  async findById(id: string) {
    const s = this.items.find((x) => x.id === id);
    return s ? { ...s } : null;
  }
  async listByGroup(groupId: string) {
    return this.items.filter((s) => s.groupId === groupId).map((s) => ({ ...s }));
  }
  async pageByGroup(groupId: string, before: PageCursor | null, take: number) {
    return this.items
      .filter((s) => s.groupId === groupId)
      .filter(after(before))
      .sort(byNewest)
      .slice(0, take)
      .map((s) => ({ ...s }));
  }
  async listByGroups(groupIds: string[]) {
    return this.items.filter((s) => groupIds.includes(s.groupId)).map((s) => ({ ...s }));
  }
  async respond(id: string, status: Exclude<SettlementStatus, 'PENDING'>, at: Date) {
    const s = this.items.find((x) => x.id === id && x.status === 'PENDING');
    if (!s) return null;
    s.status = status;
    s.respondedAt = at;
    return { ...s };
  }
  async removePending(id: string) {
    const i = this.items.findIndex((x) => x.id === id && x.status === 'PENDING');
    if (i < 0) return false;
    this.items.splice(i, 1);
    return true;
  }
}

/** Cần danh sách user để trả tên/số; Nest inject cùng instance UsersRepository. */
@Injectable()
export class InMemoryFriendsRepository extends FriendsRepository {
  pairs = new Set<string>();
  constructor(private readonly users: UsersRepository) {
    super();
  }
  async list(userId: string) {
    const ids = [...this.pairs]
      .filter((p) => p.startsWith(`${userId}>`))
      .map((p) => p.split('>')[1]!);
    const users = await this.users.findManyByIds(ids);
    return users.map(toFriend);
  }
  async filterFriendIds(userId: string, candidateIds: string[]) {
    return candidateIds.filter((id) => this.pairs.has(`${userId}>${id}`));
  }
  /** Mới gửi nằm cuối. */
  private pending = new Set<string>();
  async relation(userId: string, otherId: string) {
    if (userId === otherId) return 'self';
    if (this.pairs.has(`${userId}>${otherId}`)) return 'friend';
    if (this.pending.has(`${userId}>${otherId}`)) return 'outgoing';
    return this.pending.has(`${otherId}>${userId}`) ? 'incoming' : 'none';
  }
  async requests(userId: string) {
    const all = [...this.pending].reverse().map((p) => p.split('>') as [string, string]);
    const people = async (ids: string[]) => {
      const users = await this.users.findManyByIds(ids);
      return ids.map((id) => toPublicUser(users.find((u) => u.id === id)!));
    };
    return {
      incoming: await people(all.filter(([, to]) => to === userId).map(([from]) => from)),
      outgoing: await people(all.filter(([from]) => from === userId).map(([, to]) => to)),
    };
  }
  async request(from: string, to: string): Promise<RequestOutcome> {
    const relation = await this.relation(from, to);
    if (relation === 'friend') return 'already-friends';
    if (relation === 'outgoing') return 'already-sent';
    if (relation === 'incoming') {
      await this.accept(from, to);
      return 'accepted';
    }
    this.pending.add(`${from}>${to}`);
    return 'sent';
  }
  async accept(userId: string, from: string) {
    if (!this.pending.delete(`${from}>${userId}`)) return false;
    this.pairs.add(`${userId}>${from}`);
    this.pairs.add(`${from}>${userId}`);
    return true;
  }
  async removeRequest(userId: string, otherId: string) {
    this.pending.delete(`${userId}>${otherId}`);
    this.pending.delete(`${otherId}>${userId}`);
  }
  async unfriend(userId: string, friendId: string) {
    this.pairs.delete(`${userId}>${friendId}`);
    this.pairs.delete(`${friendId}>${userId}`);
  }
}

@Injectable()
export class InMemoryNotificationsRepository extends NotificationsRepository {
  items: (NotificationRecord & { userId: string })[] = [];
  async createMany(items: NewNotification[]) {
    for (const n of items)
      this.items.push({ ...n, id: nextId('notice'), readAt: null, createdAt: new Date() });
  }
  async page(userId: string, before: PageCursor | null, take: number) {
    return this.items
      .filter((n) => n.userId === userId)
      .filter(after(before))
      .sort(byNewest)
      .slice(0, take)
      .map(({ id, title, body, data, readAt, createdAt }) => ({
        id,
        title,
        body,
        data,
        readAt,
        createdAt,
      }));
  }
  async countUnread(userId: string) {
    return this.items.filter((n) => n.userId === userId && !n.readAt).length;
  }
  async markRead(userId: string, until: Date) {
    for (const n of this.items)
      if (n.userId === userId && !n.readAt && n.createdAt <= until) n.readAt = new Date();
  }
}

@Injectable()
export class InMemoryFileStorage extends FileStorage {
  files = new Map<string, Buffer>();
  async save(folder: FileFolder, data: Buffer, ext: string) {
    const path = `${folder}/${nextId('file')}.${ext}`;
    this.files.set(path, data);
    return path;
  }
  async removeByUrl(folder: FileFolder, url: string) {
    this.files.delete(`${folder}/${url.split('/').at(-1)}`);
  }
}

@Injectable()
export class InMemoryEmailCodesRepository extends EmailCodesRepository {
  codes = new Map<string, EmailCodeRecord>();
  async find(userId: string, purpose: EmailCodePurpose) {
    const c = this.codes.get(`${userId}|${purpose}`);
    return c ? { ...c } : null;
  }
  async save(record: EmailCodeRecord) {
    this.codes.set(`${record.userId}|${record.purpose}`, { ...record });
  }
  async takeAttempt(userId: string, purpose: EmailCodePurpose, max: number, now: Date) {
    const c = this.codes.get(`${userId}|${purpose}`);
    if (!c || c.attempts >= max || c.expiresAt <= now) return null;
    c.attempts++;
    return { ...c };
  }
  async consume({ userId, purpose, codeHash }: EmailCodeRecord) {
    const key = `${userId}|${purpose}`;
    return this.codes.get(key)?.codeHash === codeHash && this.codes.delete(key);
  }
}

/** ID token giả: test đăng ký trước token nào ứng với người nào. */
@Injectable()
export class FakeGoogleVerifier extends GoogleVerifier {
  people = new Map<string, GoogleIdentity>();
  async verify(idToken: string) {
    const person = this.people.get(idToken);
    if (!person) throw new UnauthorizedException();
    return person;
  }
}

/** Ghi lại email thay vì gửi thật. */
@Injectable()
export class FakeMailSender extends MailSender {
  sent: MailMessage[] = [];
  assertReady() {}
  async send(message: MailMessage) {
    this.sent.push(message);
  }
}

@Injectable()
export class InMemoryPushTokensRepository extends PushTokensRepository {
  tokens = new Map<string, string>(); // token -> userId
  constructor(private readonly users: UsersRepository) {
    super();
  }
  async save(userId: string, token: string) {
    this.tokens.set(token, userId);
  }
  async remove(userId: string, token: string) {
    if (this.tokens.get(token) === userId) this.tokens.delete(token);
  }
  async listForUsers(userIds: string[]) {
    const enabled = (await this.users.findManyByIds(userIds))
      .filter((u) => u.notificationsEnabled)
      .map((u) => u.id);
    return [...this.tokens]
      .filter(([, userId]) => enabled.includes(userId))
      .map(([token, userId]) => ({ userId, token }));
  }
  async deleteTokens(tokens: string[]) {
    for (const t of tokens) this.tokens.delete(t);
  }
}

/** Ghi lại tin đã gửi thay vì gọi Expo thật. */
@Injectable()
export class FakePushSender extends PushSender {
  sent: PushMessage[] = [];
  async send(messages: PushMessage[]) {
    this.sent.push(...messages);
    return { invalidTokens: [] };
  }
}

@Injectable()
export class InMemoryRemindersRepository extends RemindersRepository {
  items: (ReminderKey & { sentAt: Date })[] = [];
  async claim(key: ReminderKey, now: Date, notAfter: Date) {
    const current = this.items.find(
      (r) =>
        r.groupId === key.groupId && r.debtorId === key.debtorId && r.creditorId === key.creditorId,
    );
    if (current && current.sentAt > notAfter) return false;
    if (current) current.sentAt = now;
    else this.items.push({ ...key, sentAt: now });
    return true;
  }
  async listForDebtor(debtorId: string, since: Date) {
    return this.items.filter((r) => r.debtorId === debtorId && r.sentAt > since);
  }
}

@Injectable()
export class InMemoryDebtLinksRepository extends DebtLinksRepository {
  items: DebtLinkRecord[] = [];
  private same = (a: DebtLinkKey) => (b: DebtLinkKey) =>
    a.groupId === b.groupId && a.debtorId === b.debtorId && a.creditorId === b.creditorId;
  async save(data: DebtLinkRecord, now: Date) {
    const current = this.items.find(this.same(data));
    const token = current && current.expiresAt > now ? current.token : data.token;
    await this.remove(data);
    const link = { ...data, token };
    this.items.push(link);
    return link;
  }
  async findByToken(token: string) {
    return this.items.find((l) => l.token === token) ?? null;
  }
  async listActive(groupId: string, creditorId: string, now: Date) {
    return this.items.filter(
      (l) => l.groupId === groupId && l.creditorId === creditorId && l.expiresAt > now,
    );
  }
  async remove(key: DebtLinkKey) {
    this.items = this.items.filter((l) => !this.same(key)(l));
  }
}
