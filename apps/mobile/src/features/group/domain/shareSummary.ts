import type { DebtEdge } from '@keepay/shared';

export interface ShareSummary {
  /** Mỗi người nợ, gom theo người nhận, lớn trước: dòng chữ trên ảnh gửi Zalo/Messenger. */
  lines: { fromUserId: string; toUserId: string; amount: number }[];
  /** Tổng người khác còn nợ tôi: quyết định có in QR nhận tiền của tôi lên ảnh hay không. */
  owedToMe: number;
}

export function shareSummary(debts: DebtEdge[], meId: string): ShareSummary {
  const lines = [...debts].sort(
    (a, b) => a.toUserId.localeCompare(b.toUserId) || b.amount - a.amount,
  );
  const owedToMe = debts.filter((d) => d.toUserId === meId).reduce((s, d) => s + d.amount, 0);
  return { lines, owedToMe };
}
