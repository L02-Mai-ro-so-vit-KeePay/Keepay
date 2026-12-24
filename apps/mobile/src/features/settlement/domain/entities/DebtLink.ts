/** Link web để người nợ xem số tiền và mã QR mà không cần cài app. */
export interface DebtLink {
  debtorId: string;
  url: string;
  expiresAt: string;
}
