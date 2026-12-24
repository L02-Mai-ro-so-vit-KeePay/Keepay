import { BANKS, findBank, parseTlv, type Bank } from '@keepay/shared';
import type { PaymentQr } from './entities/PaymentQr';

interface BankApp {
  /** Mã app của dl.vietqr.io, có khi khác mã ngân hàng. */
  id: string;
  /** App tự điền người nhận, số tiền và nội dung từ link. */
  autofill?: true;
}

/**
 * Theo api.vietqr.io/v2/android-app-deeplinks và ios-app-deeplinks (24/12/2026).
 * Không có VietABank vì danh sách gốc ghi lẫn với app của VietBank.
 */
const BANK_APPS: Record<string, BankApp> = {
  '970415': { id: 'icb', autofill: true },
  '970418': { id: 'bidv', autofill: true },
  '970448': { id: 'ocb', autofill: true },
  '970416': { id: 'acb', autofill: true },
  '970422': { id: 'mb', autofill: true },
  '970436': { id: 'vcb' },
  '970407': { id: 'tcb' },
  '970432': { id: 'vpb' },
  '970441': { id: 'vib-2' },
  '970443': { id: 'shb' },
  '970449': { id: 'lpb' },
  '970440': { id: 'seab' },
  '970429': { id: 'scb' },
  '546034': { id: 'cake' },
  '970437': { id: 'hdb' },
  '970405': { id: 'vba' },
  '970423': { id: 'tpb' },
  '963388': { id: 'timo' },
  '970424': { id: 'shbvn' },
  '970428': { id: 'nab' },
  '970425': { id: 'abb' },
  '970431': { id: 'eib' },
  '970446': { id: 'coopbank' },
  '970412': { id: 'pvcb' },
  '970457': { id: 'wvn' },
  '970452': { id: 'klb' },
  '970438': { id: 'bvb' },
  '970419': { id: 'ncb' },
  '970414': { id: 'mbv' },
  '970400': { id: 'sgicb' },
  '422589': { id: 'cimb' },
};

export const PAYING_BANKS: readonly Bank[] = BANKS.filter((b) => BANK_APPS[b.bin]);

export const hasBankApp = (bin: string | null | undefined): bin is string =>
  !!bin && bin in BANK_APPS;

export const canAutofill = (payBin: string, qr: PaymentQr): boolean =>
  !!BANK_APPS[payBin]?.autofill && !!findBank(qr.recipient.bankBin);

/** Nội dung chuyển khoản nằm ở tag 08 bên trong tag 62 của mã VietQR. */
export const transferContent = (payload: string) =>
  parseTlv(parseTlv(payload)['62'] ?? '')['08'] ?? '';

const query = (value: string) => encodeURIComponent(value).replace(/%20/g, '+');

/** Link mở app ngân hàng của người trả. App không tự điền thì không gửi thông tin người nhận. */
export function bankAppLink(payBin: string, qr: PaymentQr, returnUrl: string): string {
  const app = BANK_APPS[payBin];
  if (!app) throw new Error(`Ngân hàng ${payBin} không có link mở app`);
  const base = `https://dl.vietqr.io/pay?app=${app.id}`;
  const receiver = findBank(qr.recipient.bankBin);
  if (!canAutofill(payBin, qr) || !receiver) return base;
  return [
    base,
    `am=${qr.amount}`,
    `tn=${query(transferContent(qr.payload))}`,
    // VietQR yêu cầu giữ nguyên dấu @ và URL trả về, không mã hoá.
    `ba=${qr.recipient.accountNumber}@${receiver.code.toLowerCase()}`,
    `bn=${query(qr.recipient.accountHolder)}`,
    `url=${returnUrl}`,
  ].join('&');
}
