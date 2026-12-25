import { bankNameOf, formatCurrency, type BankAccountInput } from '@keepay/shared';

export interface ReminderTone {
  id: 'soft' | 'clear' | 'fun';
  label: string;
  text: string;
}

/** Lời soạn sẵn khi tự nhắn, nhẹ nhất đứng đầu; `about` là tên khoản chi hoặc tên nhóm. */
export function reminderTones(amount: number, about: string): ReminderTone[] {
  const money = formatCurrency(amount);
  return [
    {
      id: 'soft',
      label: 'Nhẹ nhàng',
      text: `Mình gửi lại phần tiền ${about} nha, khi nào tiện bạn xem giúp mình.`,
    },
    {
      id: 'clear',
      label: 'Rõ số tiền',
      text: `Tiền ${about} phần bạn là ${money} nè, tiện lúc nào chuyển mình lúc đó nha.`,
    },
    {
      id: 'fun',
      label: 'Vui vui',
      text: `Còn ${money} tiền ${about} nữa là tụi mình huề nè 😄`,
    },
  ];
}

/** Lời nhắc kèm link xem nợ và số tài khoản để người nhận chuyển ngay. */
export function composeReminder(
  text: string,
  bank: BankAccountInput | null,
  linkUrl: string | null = null,
): string {
  return [
    text.trim(),
    linkUrl && `Xem số tiền và mã QR: ${linkUrl}`,
    bank && `${bankNameOf(bank.bankBin)}: ${bank.accountNumber}\n${bank.accountHolder}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}
