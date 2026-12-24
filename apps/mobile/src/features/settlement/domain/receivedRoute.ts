/** Đường dẫn màn "Đã nhận đủ", mở từ mọi nơi có nút xác nhận đã nhận tiền. */
export function receivedRoute(
  groupId: string,
  s: { fromUserId: string; amount: number; expenseId?: string | null },
) {
  const expense = s.expenseId ? `&expenseId=${s.expenseId}` : '';
  return `/group/${groupId}/received?fromUserId=${s.fromUserId}&amount=${s.amount}${expense}` as const;
}
