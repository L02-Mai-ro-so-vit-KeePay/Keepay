import { bankNameOf, formatCurrency, type BankAccountInput } from '@keepay/shared';

/** Các lời nhắc soạn sẵn; `about` là tên khoản chi hoặc tên nhóm. */
export function reminderTexts(amount: number, about: string): string[] {
  const money = formatCurrency(amount);
  return [
    `Ê nhớ chuyển ${money} tiền ${about} cho mình nha!`,
    `Khi nào tiện thì chuyển mình ${money} tiền ${about} nhé, không gấp đâu.`,
    `Mình đang gom lại tiền ${about}, phần của bạn là ${money} nè.`,
  ];
}

/** Lời nhắc kèm link xem nợ và số tài khoản để người nhận chuyển ngay. */
export function composeReminder(
  text: string,
  bank: BankAccountInput | null,
  linkUrl: string | null = null,
): string {
  return [
    text,
    linkUrl && `Xem số tiền và mã QR: ${linkUrl}`,
    bank && `${bankNameOf(bank.bankBin)}: ${bank.accountNumber}\n${bank.accountHolder}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}
