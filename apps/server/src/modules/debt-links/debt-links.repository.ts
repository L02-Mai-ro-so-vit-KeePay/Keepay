export interface DebtLinkRecord {
  /** Ai có token đều mở được trang, nên không ghi vào log. */
  token: string;
  groupId: string;
  debtorId: string;
  creditorId: string;
  expiresAt: Date;
}
export type DebtLinkKey = Pick<DebtLinkRecord, 'groupId' | 'debtorId' | 'creditorId'>;

/** Mỗi cặp người nợ và người nhận trong một nhóm có tối đa một link. */
export abstract class DebtLinksRepository {
  /**
   * Link còn hạn thì giữ token và gia hạn, để tin nhắn đã gửi trước vẫn mở được;
   * hết hạn thì thay bằng `data.token`.
   */
  abstract save(data: DebtLinkRecord, now: Date): Promise<DebtLinkRecord>;
  abstract findByToken(token: string): Promise<DebtLinkRecord | null>;
  abstract listActive(groupId: string, creditorId: string, now: Date): Promise<DebtLinkRecord[]>;
  abstract remove(key: DebtLinkKey): Promise<void>;
}
