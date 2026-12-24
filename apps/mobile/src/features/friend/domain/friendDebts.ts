import type { Balances } from '@/features/group/domain/entities/Group';
import type { Friend } from './entities/Friend';
import type { FriendDebt } from './entities/FriendDebt';

export type FriendFilter = 'all' | 'owesMe' | 'iOwe';

export interface GroupBalances {
  groupId: string;
  groupName: string;
  balances: Balances;
}

/** Gom công nợ đã rút gọn của từng nhóm thành số nợ giữa tôi và từng người. */
export function friendDebtsOf(meId: string, groups: GroupBalances[]): Record<string, FriendDebt> {
  const out: Record<string, FriendDebt> = {};
  const debtWith = (friendId: string) =>
    (out[friendId] ??= { friendId, net: 0, groups: [], pendingOut: 0, pendingIn: 0 });
  for (const { groupId, groupName, balances } of groups) {
    // payable đã trừ các lần đang chờ, nên không mời ai trả thêm lần nữa.
    for (const d of balances.payable) {
      if (d.fromUserId !== meId && d.toUserId !== meId) continue;
      const amount = d.fromUserId === meId ? -d.amount : d.amount;
      const debt = debtWith(d.fromUserId === meId ? d.toUserId : d.fromUserId);
      debt.net += amount;
      debt.groups.push({ groupId, groupName, amount });
    }
    for (const p of balances.pending) {
      if (p.fromUserId === meId) debtWith(p.toUserId).pendingOut += p.amount;
      else if (p.toUserId === meId) debtWith(p.fromUserId).pendingIn += p.amount;
    }
  }
  return out;
}

/** Bỏ dấu để gõ "ngoc" vẫn tìm ra "Ngọc". */
const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();

export function filterFriends(
  friends: Friend[],
  debts: Record<string, FriendDebt>,
  query: string,
  filter: FriendFilter,
): Friend[] {
  const text = fold(query);
  const digits = query.replace(/\D/g, '');
  return friends.filter((f) => {
    const net = debts[f.id]?.net ?? 0;
    if (filter === 'owesMe' && net <= 0) return false;
    if (filter === 'iOwe' && net >= 0) return false;
    if (!text) return true;
    return fold(f.displayName).includes(text) || (digits !== '' && f.phone.includes(digits));
  });
}
