import { bankNameOf } from '@keepay/shared';
import * as Linking from 'expo-linking';
import { useEffect, useRef, useState } from 'react';
import { container } from '@/core/di/container';
import { BankLogo } from '@/shared/bank/BankLogo';
import { BankPickerSheet } from '@/shared/bank/BankPickerSheet';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { ErrorText } from '@/shared/components/Screen';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors } from '@/shared/theme';
import { bankAppLink, canAutofill, PAYING_BANKS } from '../../domain/bankApp';
import type { PaymentQr } from '../../domain/entities/PaymentQr';

interface Props {
  qr: PaymentQr;
  saveQrImage: () => Promise<void>;
  /** Gọi ngay trước khi rời KeePay sang app ngân hàng. */
  onLeave: () => void;
}

/** Nút sang thẳng app ngân hàng của người trả, nhớ ngân hàng cho lần sau. */
export function OpenBankCard({ qr, saveQrImage, onLeave }: Props) {
  const [bin, setBin] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const savedPayload = useRef<string | null>(null);
  const open = useAsyncAction();

  useEffect(() => {
    let alive = true;
    container.settlement.payingBank
      .execute()
      .then((found) => alive && setBin((current) => current ?? found))
      // Không đọc được gợi ý thì người dùng tự chọn, không cần báo lỗi.
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const openBank = (target: string) =>
    open.run(async () => {
      if (!canAutofill(target, qr) && savedPayload.current !== qr.payload) {
        await saveQrImage();
        savedPayload.current = qr.payload;
      }
      onLeave();
      await Linking.openURL(bankAppLink(target, qr, Linking.createURL('bank-return')));
    });

  const pick = (picked: string) => {
    setPicking(false);
    setBin(picked);
    void container.settlement.savePayingBank.execute(picked).catch(() => {});
    // Lần đầu bấm nút là để mở app, nên chọn xong thì mở luôn; còn "Đổi" chỉ đổi ngân hàng.
    if (!bin) void openBank(picked);
  };

  const name = bin ? bankNameOf(bin) : '';
  return (
    <Card>
      <Button
        title={bin ? `Mở ${name}` : 'Mở app ngân hàng'}
        icon={bin ? undefined : 'external-link'}
        leading={bin ? <BankLogo bin={bin} size={32} /> : undefined}
        loading={open.loading}
        onPress={() => (bin ? void openBank(bin) : setPicking(true))}
      />
      <ErrorText message={open.error} />
      {bin ? (
        <>
          <AppText variant="caption" color={colors.textSecondary} align="center">
            {canAutofill(bin, qr)
              ? 'Số tài khoản, số tiền và nội dung được điền sẵn. Kiểm tra lại trước khi chuyển.'
              : `KeePay lưu sẵn ảnh QR. Trong ${name}, chọn quét QR rồi lấy ảnh vừa lưu.`}
          </AppText>
          <Button compact variant="ghost" title="Đổi ngân hàng" onPress={() => setPicking(true)} />
        </>
      ) : null}
      <BankPickerSheet
        visible={picking}
        title="Bạn trả bằng ngân hàng nào?"
        banks={PAYING_BANKS}
        value={bin ?? undefined}
        onClose={() => setPicking(false)}
        onPick={pick}
      />
    </Card>
  );
}
