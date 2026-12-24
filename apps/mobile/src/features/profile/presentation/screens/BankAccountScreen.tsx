import { BANK_BINS } from '@keepay/shared';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { container } from '@/core/di/container';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { Chip, ChipGroup } from '@/shared/components/Chip';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { TextField } from '@/shared/components/TextField';
import { showToast } from '@/shared/components/Toast';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors } from '@/shared/theme';

const banks = Object.values(BANK_BINS);

/** Tài khoản ngân hàng dùng để tạo VietQR khi bạn bè trả tiền cho tôi. */
export function BankAccountScreen() {
  const router = useRouter();
  const [bankBin, setBankBin] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const load = useAsyncAction();
  const save = useAsyncAction();
  const runLoad = load.run;

  const reload = useCallback(
    () =>
      runLoad(async () => {
        const { bankAccount } = await container.profile.get.execute();
        if (!bankAccount) return;
        setBankBin(bankAccount.bankBin);
        setAccountNumber(bankAccount.accountNumber);
        setAccountHolder(bankAccount.accountHolder);
      }),
    [runLoad],
  );
  useEffect(() => {
    void reload();
  }, [reload]);

  const submit = async () => {
    const ok = await save.run(async () => {
      await container.profile.saveBankAccount.execute({ bankBin, accountNumber, accountHolder });
      return true;
    });
    if (!ok) return;
    showToast('Đã lưu tài khoản nhận tiền');
    if (router.canGoBack()) router.back();
    else router.replace('/profile');
  };

  return (
    <Screen
      header={<TopBar title="Nhận tiền vào" />}
      footer={
        <Button
          title="Lưu tài khoản"
          loading={save.loading}
          disabled={load.loading}
          onPress={() => void submit()}
        />
      }
    >
      <AppText variant="body" color={colors.textSecondary}>
        Dùng để tạo mã VietQR khi bạn bè trả tiền cho bạn. Chỉ thành viên cùng nhóm thấy số tài
        khoản.
      </AppText>
      <ChipGroup>
        {banks.map((b) => (
          <Chip
            key={b.bin}
            label={b.name}
            selected={bankBin === b.bin}
            onPress={() => setBankBin(b.bin)}
          />
        ))}
      </ChipGroup>
      <TextField
        label="Số tài khoản"
        value={accountNumber}
        onChangeText={setAccountNumber}
        keyboardType="number-pad"
      />
      <TextField
        label="Tên chủ tài khoản"
        value={accountHolder}
        onChangeText={setAccountHolder}
        autoCapitalize="characters"
      />
      <ErrorText
        message={load.error ?? save.error}
        onRetry={load.error ? () => void reload() : undefined}
      />
    </Screen>
  );
}
