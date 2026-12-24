import { formatCurrency, type BankAccountInput } from '@keepay/shared';
import { bankNameOf } from '@/features/expense/domain/expenseRole';

/** Các lời nhắc soạn sẵn; `about` là tên khoản chi hoặc tên nhóm. */
export function reminderTexts(amount: number, about: string): string[] {
  const money = formatCurrency(amount);
  return [
    `Ê nhớ chuyển ${money} tiền ${about} cho mình nha!`,
    `Khi nào tiện thì chuyển mình ${money} tiền ${about} nhé, không gấp đâu.`,
    `Mình đang gom lại tiền ${about}, phần của bạn là ${money} nè.`,
  ];
}

/** Lời nhắc kèm số tài khoản để người nhận chép và chuyển ngay. */
export function composeReminder(text: string, bank: BankAccountInput | null): string {
  if (!bank) return text;
  return `${text}\n\n${bankNameOf(bank.bankBin)}: ${bank.accountNumber}\n${bank.accountHolder}`;
}
