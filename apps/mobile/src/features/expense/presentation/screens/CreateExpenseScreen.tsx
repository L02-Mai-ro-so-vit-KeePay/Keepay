import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { useAppSelector } from '@/core/store/hooks';
import type { GroupDetail } from '@/features/group/domain/entities/Group';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { Keypad } from '@/shared/components/Keypad';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { TextField } from '@/shared/components/TextField';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, space } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { previewSplit, type SplitDraft } from '../../domain/splitDraft';
import type { SplitSpec } from '../../domain/usecases/expense.usecases';
import { BillPicker } from '../components/BillPicker';
import { SplitEditor } from '../components/SplitEditor';

type Step = 'amount' | 'split' | 'extras';
const titles: Record<Step, string> = {
  amount: 'Ghi khoản chi',
  split: 'Chia cho ai?',
  extras: 'Bill & người nhận',
};

function toSpec(d: SplitDraft, splits: { userId: string; amount: number }[]): SplitSpec {
  if (d.mode === 'equal') return { type: 'equal', userIds: d.selected };
  if (d.mode === 'percent')
    return {
      type: 'percent',
      parts: Object.entries(d.percents).map(([userId, percent]) => ({ userId, percent })),
    };
  return { type: 'custom', splits };
}

/** Tạo khoản chi 3 bước: số tiền → chia → bill & người trả (thiết kế 10, 12–16). */
export function CreateExpenseScreen({ groupId }: { groupId: string }) {
  const router = useRouter();
  const meId = useAppSelector((s) => s.auth.user?.id) ?? '';
  const [step, setStep] = useState<Step>('amount');
  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [hasBank, setHasBank] = useState(true);
  const [amount, setAmount] = useState(0);
  const [description, setDescription] = useState('');
  const [paidById, setPaidById] = useState(meId);
  const [draft, setDraft] = useState<SplitDraft>({
    mode: 'equal',
    selected: [],
    amounts: {},
    percents: {},
  });
  const [billUri, setBillUri] = useState<string | null>(null);
  const [payerOpen, setPayerOpen] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const load = useAsyncAction();
  const save = useAsyncAction();
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    void load.run(async () => {
      const [g, profile] = await Promise.all([
        container.group.detail.execute(groupId),
        container.profile.get.execute(),
      ]);
      setGroup(g);
      setHasBank(!!profile.bankAccount);
      setDraft((d) => ({ ...d, selected: g.memberIds }));
    });
  }, [groupId, load.run]);

  const preview = useMemo(() => previewSplit(amount, draft), [amount, draft]);
  const members = group?.members ?? [];
  const nameOf = (id: string) => members.find((m) => m.id === id)?.displayName ?? '…';
  const payerName = paidById === meId ? 'Bạn' : nameOf(paidById);

  const openDetail = (expenseId: string) =>
    router.replace(`/group/${groupId}/expense/${expenseId}`);

  const submit = async () => {
    setLocalError(null);
    const created = await save.run(async () => {
      const billImageUrl = billUri
        ? await container.expense.uploadBill.execute(billUri)
        : undefined;
      return container.expense.create.execute({
        groupId,
        description,
        amount,
        paidById,
        split: toSpec(draft, preview.splits),
        billImageUrl,
      });
    });
    if (!created) return;
    // Người nhận tiền chưa có tài khoản ngân hàng thì bạn bè không quét QR được: nhắc ngay.
    if (paidById === meId && !hasBank) setCreatedId(created.id);
    else openDetail(created.id);
  };

  const back = () => {
    if (step === 'extras') setStep('split');
    else if (step === 'split') setStep('amount');
    else router.back();
  };

  const footer =
    step === 'amount' ? (
      <Button
        title="Tiếp tục"
        disabled={amount <= 0 || description.trim().length === 0}
        onPress={() => setStep('split')}
      />
    ) : step === 'split' ? (
      <Button title="Tiếp tục" disabled={!!preview.problem} onPress={() => setStep('extras')} />
    ) : (
      <Button
        variant="action"
        title={`Lưu khoản ${formatCurrency(amount)}`}
        loading={save.loading}
        onPress={() => void submit()}
      />
    );

  return (
    <Screen header={<TopBar title={titles[step]} onBack={back} />} footer={footer}>
      <ErrorText message={load.error ?? save.error ?? localError} />
      {step === 'amount' ? (
        <>
          <View style={styles.amount}>
            <AppText variant="caption" color={colors.textSecondary}>
              Tổng số tiền
            </AppText>
            <AppText variant="amountL" accessibilityLiveRegion="polite">
              {formatCurrency(amount)}
            </AppText>
          </View>
          <TextField
            label="Nội dung"
            value={description}
            onChangeText={setDescription}
            placeholder="VD: Ăn tối, taxi, tiền phòng"
            maxLength={120}
          />
          <Keypad value={amount} onChange={setAmount} />
        </>
      ) : null}

      {step === 'split' ? (
        <>
          <AppText variant="bodyStrong" align="center">
            {description} · {formatCurrency(amount)}
          </AppText>
          <SplitEditor
            members={members}
            meId={meId}
            draft={draft}
            preview={preview}
            onChange={setDraft}
          />
        </>
      ) : null}

      {step === 'extras' ? (
        <>
          <Card>
            <ListRow
              leading={<Avatar id={paidById} name={nameOf(paidById)} />}
              title={`${payerName} đã trả`}
              subtitle="Người nhận tiền từ mọi người"
              trailing={
                <Button compact variant="ghost" title="Đổi" onPress={() => setPayerOpen(true)} />
              }
            />
          </Card>
          <BillPicker uri={billUri} onChange={setBillUri} onError={setLocalError} />
          <Card>
            {preview.splits.map((s) => (
              <ListRow
                key={s.userId}
                leading={<Avatar id={s.userId} name={nameOf(s.userId)} size={36} />}
                title={s.userId === meId ? 'Bạn' : nameOf(s.userId)}
                subtitle={s.userId === paidById ? 'Người trả, không cần chuyển' : undefined}
                trailing={<AppText variant="bodyStrong">{formatCurrency(s.amount)}</AppText>}
              />
            ))}
          </Card>
        </>
      ) : null}

      <Sheet visible={payerOpen} onClose={() => setPayerOpen(false)} title="Ai đã trả tiền?">
        {members.map((m) => (
          <ListRow
            key={m.id}
            leading={<Avatar id={m.id} name={m.displayName} />}
            title={m.id === meId ? `${m.displayName} (bạn)` : m.displayName}
            trailing={
              m.id === paidById ? (
                <AppText variant="captionStrong" color={colors.brand}>
                  Đang chọn
                </AppText>
              ) : undefined
            }
            onPress={() => {
              setPaidById(m.id);
              setPayerOpen(false);
            }}
          />
        ))}
      </Sheet>

      <Sheet
        visible={!!createdId}
        onClose={() => createdId && openDetail(createdId)}
        title="Thêm tài khoản nhận tiền?"
      >
        <AppText variant="body" color={colors.textSecondary}>
          Bạn chưa có tài khoản ngân hàng, nên mọi người chưa quét được mã QR để trả bạn.
        </AppText>
        <Button
          title="Thêm tài khoản"
          onPress={() => {
            setCreatedId(null);
            router.replace('/(main)/profile');
          }}
        />
        <Button variant="ghost" title="Để sau" onPress={() => createdId && openDetail(createdId)} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  amount: { alignItems: 'center', gap: space.xs, paddingVertical: space.lg },
});
