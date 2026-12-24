import type { Balances, GroupDetail, GroupMember } from './entities/Group';

/** Cả người đã rời, để lịch sử và khoản chi cũ vẫn hiện tên họ. */
export function everyone(group: GroupDetail): GroupMember[] {
  return [...group.members, ...group.formerMembers];
}

export type LeaveBlocker =
  { kind: 'pending' } | { kind: 'owes'; amount: number } | { kind: 'owed'; amount: number };

/** Lưu trữ là cho cả nhóm, nên mọi người đều phải huề và không còn lần chuyển đang chờ. */
export function canArchive(balances: Balances): boolean {
  return balances.pending.length === 0 && Object.values(balances.net).every((n) => n === 0);
}

/** Lý do chưa rời nhóm được, cùng quy tắc với server; null là rời được. */
export function leaveBlocker(balances: Balances, meId: string): LeaveBlocker | null {
  if (balances.pending.some((p) => p.fromUserId === meId || p.toUserId === meId))
    return { kind: 'pending' };
  const net = balances.net[meId] ?? 0;
  if (net === 0) return null;
  return net < 0 ? { kind: 'owes', amount: -net } : { kind: 'owed', amount: net };
}
