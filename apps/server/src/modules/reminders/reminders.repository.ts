export interface ReminderKey {
  groupId: string;
  debtorId: string;
  creditorId: string;
}

/** Mỗi cặp người nợ và người nhận trong một nhóm chỉ giữ lần nhắc gần nhất. */
export abstract class RemindersRepository {
  /** Ghi lần nhắc mới; trả false nếu đã nhắc sau `notAfter`, kể cả khi hai yêu cầu tới cùng lúc. */
  abstract claim(key: ReminderKey, now: Date, notAfter: Date): Promise<boolean>;
  abstract listForDebtor(
    debtorId: string,
    since: Date,
  ): Promise<{ groupId: string; creditorId: string; sentAt: Date }[]>;
}
