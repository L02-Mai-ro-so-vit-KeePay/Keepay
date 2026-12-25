import { formatCurrency } from '../money/format';

export interface ReminderNoticeInput {
  amount: number;
  groupName: string;
  /** Nhắc theo một khoản chi; bỏ trống là nhắc nợ chung của nhóm. */
  expense?: string | null;
}

/**
 * Lời KeePay gửi cho người nợ. App người nhắc xem trước bằng chính hàm này, nên hai bên luôn khớp.
 * Không nêu tên người nhắc, và cũng không được viết như thể hệ thống tự nhắc.
 */
export function reminderNotice({ amount, groupName, expense }: ReminderNoticeInput) {
  // Nhiều nhóm tự đặt tên là "Nhóm ...", thêm chữ nữa sẽ bị lặp.
  const group = /^nhóm\s/i.test(groupName) ? groupName : `nhóm ${groupName}`;
  const about = expense ? ` tiền ${expense}` : '';
  return {
    title: 'Còn một khoản chưa trả',
    body: `Bạn còn ${formatCurrency(amount)}${about} trong ${group}. Tiện lúc nào trả lúc đó nha.`,
  };
}
