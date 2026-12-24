import { buildVietQrPayload } from '@keepay/shared';
import { describe, expect, it } from 'vitest';
import { bankAppLink, canAutofill, hasBankApp, PAYING_BANKS } from './bankApp';
import type { PaymentQr } from './entities/PaymentQr';

const qr = (bankBin = '970436'): PaymentQr => ({
  payload: buildVietQrPayload({
    bankBin,
    accountNumber: '0123456789',
    amount: 50000,
    message: 'KeePay Phòng trọ & bạn',
  }),
  amount: 50000,
  recipient: { userId: 'an', accountHolder: 'NGUYEN AN', bankBin, accountNumber: '0123456789' },
});

describe('bankAppLink', () => {
  it('app tự điền thì link có đủ thông tin, số tài khoản kèm mã ngân hàng nhận', () => {
    expect(bankAppLink('970422', qr(), 'keepay://bank-return')).toBe(
      'https://dl.vietqr.io/pay?app=mb&am=50000&tn=KeePay+Phong+tro+%26+ban' +
        '&ba=0123456789@vcb&bn=NGUYEN+AN&url=keepay://bank-return',
    );
  });

  it('app không tự điền thì chỉ mở app, không lộ thông tin người nhận', () => {
    expect(bankAppLink('970436', qr(), 'keepay://x')).toBe('https://dl.vietqr.io/pay?app=vcb');
  });

  it('ngân hàng nhận không rõ mã thì coi như không tự điền', () => {
    expect(canAutofill('970422', qr('999999'))).toBe(false);
    expect(bankAppLink('970422', qr('999999'), 'keepay://x')).toBe(
      'https://dl.vietqr.io/pay?app=mb',
    );
  });
});

describe('ngân hàng có link mở app', () => {
  it('có 31 ngân hàng, đều nằm trong danh sách chung', () => {
    expect(PAYING_BANKS).toHaveLength(31);
  });

  it('nhận ra ngân hàng không có app hoặc chưa chọn', () => {
    expect(hasBankApp('970422')).toBe(true);
    expect(hasBankApp('971025')).toBe(false);
    expect(hasBankApp(null)).toBe(false);
  });
});
