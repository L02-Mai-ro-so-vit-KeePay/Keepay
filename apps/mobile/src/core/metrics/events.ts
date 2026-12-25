type YesNo = 'yes' | 'no';
export const yesNo = (value: unknown): YesNo => (value ? 'yes' : 'no');

/**
 * Mọi sự kiện được phép gửi đi. Chỉ dùng số đếm và lựa chọn có sẵn; không thêm tên, số điện thoại,
 * số tài khoản, số tiền, nội dung khoản chi hay id.
 */
export interface MetricEvents {
  sign_up: Record<string, never>;
  login: Record<string, never>;
  password_reset: Record<string, never>;
  email_verified: Record<string, never>;
  email_skipped: Record<string, never>;
  account_deleted: Record<string, never>;
  bank_account_saved: Record<string, never>;
  avatar_saved: { kind: 'photo' | 'preset' };
  notifications_set: { enabled: YesNo };
  friend_requested: Record<string, never>;
  friend_accepted: Record<string, never>;
  group_created: { members: number };
  member_added: Record<string, never>;
  expense_step: { step: string };
  expense_created: { split: string; people: number; has_bill: YesNo };
  expense_updated: Record<string, never>;
  expense_deleted: Record<string, never>;
  bank_opened: { autofill: YesNo };
  payment_reported: { for_expense: YesNo };
  payment_answered: { action: string };
  payment_cancelled: Record<string, never>;
  reminder_sent: { for_expense: YesNo };
  debt_link_created: Record<string, never>;
  app_ready: { duration_ms: number };
  api_error: { route: string; status: string };
  api_slow: { route: string; duration_ms: number };
}

/** Tên màn từ route khai báo trong `src/app`, nên id và mã mời chỉ hiện là `[id]`, `[code]`. */
export function screenNameOf(segments: readonly string[]): string {
  const visible = segments.filter((s) => !s.startsWith('('));
  return visible.length ? visible.join('/') : 'home';
}

/** Đường dẫn API đã bỏ query và thay id bằng `:id`. */
export function apiRouteOf(method = 'get', url = ''): string {
  const path = url
    .split('?')[0]!
    .split('/')
    .map((part) => (/^[a-z-]{0,20}$/.test(part) ? part : ':id'))
    .join('/');
  return `${method.toUpperCase()} ${path}`;
}
