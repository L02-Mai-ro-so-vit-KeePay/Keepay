/**
 * Màn mở ra khi chạm thông báo, theo `data` server gửi kèm
 * (expenses.service / settlements.service). Dữ liệu lạ thì không điều hướng.
 */
export function routeForPush(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const { groupId, expenseId } = data as Record<string, unknown>;
  if (typeof groupId !== 'string' || !groupId) return null;
  if (typeof expenseId === 'string' && expenseId) return `/group/${groupId}/expense/${expenseId}`;
  return `/group/${groupId}`;
}
