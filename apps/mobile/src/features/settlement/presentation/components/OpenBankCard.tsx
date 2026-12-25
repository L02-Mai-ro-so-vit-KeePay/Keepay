import { bankNameOf } from '@keepay/shared';
import * as Linking from 'expo-linking';
import { useEffect, useRef, useState } from 'react';
import { BANK_RETURN_URL } from '@/core/config/env';
import { container } from '@/core/di/container';
import { yesNo } from '@/core/metrics/events';
import { track } from '@/core/metrics/metrics';
import { BankLogo } from '@/shared/bank/BankLogo';
import { BankPickerSheet } from '@/shared/bank/BankPickerSheet';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { Disclosure } from '@/shared/components/Disclosure';
import { Steps } from '@/shared/components/Steps';
import { ErrorText } from '@/shared/components/Screen';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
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
      // Link điền sẵn không phải app nào cũng nhận, nên luôn có ảnh QR để quét thay.
      if (savedPayload.current !== qr.payload) {
        try {
          await saveQrImage();
          savedPayload.current = qr.payload;
        } catch (e) {
          if (!canAutofill(target, qr)) throw e;
        }
      }
      onLeave();
      await Linking.openURL(bankAppLink(target, qr, BANK_RETURN_URL));
      track('bank_opened', { autofill: yesNo(canAutofill(target, qr)) });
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
          <Disclosure title="Xem hướng dẫn">
            <Steps
              items={[
                `KeePay lưu ảnh QR rồi mở ${name}`,
                `Nếu ${name} chưa điền sẵn, chọn quét QR`,
                'Lấy ảnh QR vừa lưu trong thư viện',
              ]}
            />
          </Disclosure>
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
