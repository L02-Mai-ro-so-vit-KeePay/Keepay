import type { DebtEdge } from '@keepay/shared';
import type { Balances } from './entities/Group';

export interface MyBalance {
  /** Còn phải chuyển hoặc còn được nhận sau khi trừ các lần đang chờ; âm = tôi phải trả. */
  open: number;
  /** Tôi đã báo chuyển nhưng người nhận chưa xác nhận. */
  pendingOut: number;
  /** Người khác báo đã chuyển cho tôi, chờ tôi xác nhận. */
  pendingIn: number;
}

/**
 * Số dư theo việc còn phải làm. Nợ thật chỉ trừ khi người nhận xác nhận, nhưng hiện nguyên số cũ sau khi
 * đã báo chuyển dễ làm người trả chuyển thêm lần nữa.
 */
export function myBalance({ payable, pending }: Balances, meId: string): MyBalance {
  const sum = <T extends { amount: number }>(items: T[], mine: (x: T) => boolean) =>
    items.filter(mine).reduce((total, x) => total + x.amount, 0);
  return {
    open: sum(payable, (d) => d.toUserId === meId) - sum(payable, (d) => d.fromUserId === meId),
    pendingOut: sum(pending, (p) => p.fromUserId === meId),
    pendingIn: sum(pending, (p) => p.toUserId === meId),
  };
}

/** Khoản của tôi lên đầu, thứ tự còn lại giữ nguyên. */
export function mineFirst(debts: DebtEdge[], meId: string): DebtEdge[] {
  const mine = (d: DebtEdge) => d.fromUserId === meId || d.toUserId === meId;
  return [...debts.filter(mine), ...debts.filter((d) => !mine(d))];
}
