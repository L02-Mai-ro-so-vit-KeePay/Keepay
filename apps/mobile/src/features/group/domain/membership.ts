import type { Balances, GroupDetail, GroupMember } from './entities/Group';

/** Cả người đã rời, để lịch sử và khoản chi cũ vẫn hiện tên họ. */
export function everyone(group: GroupDetail): GroupMember[] {
  return [...group.members, ...group.formerMembers];
}

export type LeaveBlocker =
  { kind: 'pending' } | { kind: 'owes'; amount: number } | { kind: 'owed'; amount: number };

/** Lý do chưa rời nhóm được, cùng quy tắc với server; null là rời được. */
export function leaveBlocker(balances: Balances, meId: string): LeaveBlocker | null {
  if (balances.pending.some((p) => p.fromUserId === meId || p.toUserId === meId))
    return { kind: 'pending' };
  const net = balances.net[meId] ?? 0;
  if (net === 0) return null;
  return net < 0 ? { kind: 'owes', amount: -net } : { kind: 'owed', amount: net };
}
