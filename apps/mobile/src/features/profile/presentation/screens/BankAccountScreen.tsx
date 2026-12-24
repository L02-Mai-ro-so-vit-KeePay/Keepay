import { BANK_BINS } from '@keepay/shared';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { container } from '@/core/di/container';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { Chip, ChipGroup } from '@/shared/components/Chip';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { SkeletonList } from '@/shared/components/Skeleton';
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
  /** Chỉ hiện form khi đã tải xong, để form trống không bị hiểu nhầm là chưa lưu tài khoản. */
  const [loaded, setLoaded] = useState(false);
  const load = useAsyncAction();
  const save = useAsyncAction();
  const runLoad = load.run;

  const reload = useCallback(
    () =>
      runLoad(async () => {
        const { bankAccount } = await container.profile.get.execute();
        if (bankAccount) {
          setBankBin(bankAccount.bankBin);
          setAccountNumber(bankAccount.accountNumber);
          setAccountHolder(bankAccount.accountHolder);
        }
        setLoaded(true);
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
        loaded ? (
          <Button title="Lưu tài khoản" loading={save.loading} onPress={() => void submit()} />
        ) : null
      }
    >
      <AppText variant="body" color={colors.textSecondary}>
        Dùng để tạo mã VietQR khi bạn bè trả tiền cho bạn. Chỉ thành viên cùng nhóm thấy số tài
        khoản.
      </AppText>
      <ErrorText message={load.error} onRetry={() => void reload()} />
      {load.loading ? <SkeletonList /> : null}
      {loaded ? (
        <>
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
          <ErrorText message={save.error} />
        </>
      ) : null}
    </Screen>
  );
}
