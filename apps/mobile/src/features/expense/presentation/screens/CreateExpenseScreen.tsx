import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { track } from '@/core/metrics/metrics';
import { markPushUseful } from '@/core/push/pushPrompt';
import { useAppSelector } from '@/core/store/hooks';
import { FirstGuide } from '@/features/guide/presentation/components/FirstGuide';
import type { GroupDetail } from '@/features/group/domain/entities/Group';
import { AppText } from '@/shared/components/AppText';
import { Avatar } from '@/shared/components/Avatar';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { FadeIn } from '@/shared/components/FadeIn';
import { Keypad } from '@/shared/components/Keypad';
import { ListRow } from '@/shared/components/ListRow';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { Sheet } from '@/shared/components/Sheet';
import { SkeletonList } from '@/shared/components/Skeleton';
import { TextField } from '@/shared/components/TextField';
import { showToast } from '@/shared/components/Toast';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { useBackHandler } from '@/shared/hooks/useBackHandler';
import { useKeyboardVisible } from '@/shared/hooks/useKeyboardVisible';
import { hapticSuccess } from '@/shared/motion/haptics';
import { colors, space } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import type { Expense } from '../../domain/entities/Expense';
import { draftFrom, percentParts, previewSplit, type SplitDraft } from '../../domain/splitDraft';
import type { SplitSpec } from '../../domain/usecases/expense.usecases';
import { BillPicker } from '../components/BillPicker';
import { SplitEditor } from '../components/SplitEditor';
import { SplitStatus } from '../components/SplitStatus';
import { ExpenseCreatedView } from './ExpenseCreatedView';

type Step = 'amount' | 'split' | 'extras';
const titles: Record<Step, string> = {
  amount: 'Ghi khoản chi',
  split: 'Chia tiền',
  extras: 'Bill & người nhận',
};
const steps: Step[] = ['amount', 'split', 'extras'];

function toSpec(
  total: number,
  d: SplitDraft,
  splits: { userId: string; amount: number }[],
): SplitSpec {
  if (d.mode === 'equal') return { type: 'equal', userIds: d.selected };
  if (d.mode === 'percent') return { type: 'percent', parts: percentParts(total, d) };
  return { type: 'custom', splits };
}

interface Props {
  groupId: string;
  /** Có thì sửa khoản chi này thay vì tạo mới. */
  expenseId?: string;
  /** Nội dung điền sẵn, ví dụ khi ghi khoản điều chỉnh. */
  initialDescription?: string;
}

/** Tạo hoặc sửa khoản chi 3 bước: số tiền → chia → bill & người trả (thiết kế 10, 12–16). */
export function CreateExpenseScreen({ groupId, expenseId, initialDescription = '' }: Props) {
  const router = useRouter();
  const meId = useAppSelector((s) => s.auth.user?.id) ?? '';
  const [step, setStep] = useState<Step>('amount');
  const [backwards, setBackwards] = useState(false);
  const typing = useKeyboardVisible();
  const [discarding, setDiscarding] = useState(false);
  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [hasBank, setHasBank] = useState(true);
  const [amount, setAmount] = useState(0);
  const [description, setDescription] = useState(initialDescription);
  const [paidById, setPaidById] = useState(meId);
  const [draft, setDraft] = useState<SplitDraft>({
    mode: 'equal',
    selected: [],
    amounts: {},
    percents: {},
  });
  const [billUri, setBillUri] = useState<string | null>(null);
  /** Ảnh đã nằm trên server của khoản chi đang sửa: giữ nguyên thì không tải lên lại. */
  const [savedBill, setSavedBill] = useState<string | null>(null);
  const [payerOpen, setPayerOpen] = useState(false);
  const [created, setCreated] = useState<Expense | null>(null);
  const load = useAsyncAction();
  const save = useAsyncAction({ toast: true });
  const [uploading, setUploading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const reload = useCallback(
    () =>
      load.run(async () => {
        const [g, profile, editing] = await Promise.all([
          container.group.detail.execute(groupId),
          container.profile.get.execute(),
          expenseId ? container.expense.get.execute(groupId, expenseId) : null,
        ]);
        setGroup(g);
        setHasBank(!!profile.bankAccount);
        if (editing) {
          setAmount(editing.amount);
          setDescription(editing.description);
          setPaidById(editing.paidById);
          setDraft(draftFrom(editing));
          setBillUri(editing.billImageUrl);
          setSavedBill(editing.billImageUrl);
        } else setDraft((d) => ({ ...d, selected: g.memberIds }));
      }),
    [groupId, expenseId, load.run],
  );
  useEffect(() => {
    void reload();
  }, [reload]);

  // Chỉ theo dõi khi tạo mới, để thấy người dùng bỏ dở ở bước nào.
  useEffect(() => {
    if (!expenseId) track('expense_step', { step });
  }, [expenseId, step]);

  const preview = useMemo(() => previewSplit(amount, draft), [amount, draft]);
  const members = group?.members ?? [];
  const nameOf = (id: string) => members.find((m) => m.id === id)?.displayName ?? '…';
  const payerName = paidById === meId ? 'Bạn' : nameOf(paidById);

  const submit = async () => {
    setLocalError(null);
    const expense = await save.run(async () => {
      let billImageUrl = billUri ? (savedBill ?? undefined) : undefined;
      if (billUri && billUri !== savedBill) {
        setUploading(true);
        billImageUrl = await container.expense.uploadBill
          .execute(billUri)
          .finally(() => setUploading(false));
      }
      const command = {
        groupId,
        description,
        amount,
        paidById,
        split: toSpec(amount, draft, preview.splits),
        billImageUrl,
      };
      return expenseId
        ? container.expense.update.execute(expenseId, command)
        : container.expense.create.execute(command);
    });
    if (!expense) return;
    hapticSuccess();
    if (expenseId) {
      showToast('Đã lưu thay đổi');
      router.back();
    } else {
      markPushUseful();
      setCreated(expense);
    }
  };

  const goTo = (next: Step) => {
    setBackwards(steps.indexOf(next) < steps.indexOf(step));
    setStep(next);
  };
  const back = () => {
    if (step === 'extras') goTo('split');
    else if (step === 'split') goTo('amount');
    else if (!created && (amount > 0 || description.trim() !== '')) setDiscarding(true);
    else router.back();
  };
  useBackHandler(back, !created);

  const title = expenseId && step === 'amount' ? 'Sửa khoản chi' : titles[step];

  // Chưa tải được bản cũ thì không cho nhập, để khỏi ghi đè bằng form trống.
  if (expenseId && !group)
    return (
      <Screen header={<TopBar title={title} />}>
        {load.error ? (
          <ErrorText message={load.error} onRetry={() => reload()} />
        ) : (
          <SkeletonList />
        )}
      </Screen>
    );

  if (created)
    return (
      <ExpenseCreatedView
        expense={created}
        meId={meId}
        nameOf={nameOf}
        bankMissing={created.paidById === meId && !hasBank}
        onAddBank={() => router.replace('/bank-account')}
        onOpenExpense={() => router.replace(`/group/${groupId}/expense/${created.id}`)}
        onDone={() => router.dismissTo(`/group/${groupId}`)}
      />
    );

  const footer =
    step === 'amount' ? (
      <Button
        title="Tiếp tục"
        disabled={amount <= 0 || description.trim().length === 0}
        onPress={() => goTo('split')}
      />
    ) : step === 'split' ? (
      <>
        <SplitStatus total={amount} draft={draft} preview={preview} />
        <Button title="Tiếp tục" disabled={!!preview.problem} onPress={() => goTo('extras')} />
      </>
    ) : (
      <Button
        variant="action"
        title={
          uploading
            ? 'Đang tải ảnh bill lên…'
            : expenseId
              ? 'Lưu thay đổi'
              : `Lưu khoản ${formatCurrency(amount)}`
        }
        loading={save.loading}
        onPress={() => void submit()}
      />
    );

  return (
    <Screen header={<TopBar title={title} onBack={back} />} footer={footer}>
      {expenseId ? null : <FirstGuide id="split" />}
      <ErrorText
        message={load.error ?? save.error ?? localError}
        onRetry={load.error ? () => reload() : undefined}
      />
      <FadeIn key={step} from={backwards ? 'left' : 'right'}>
        {step === 'amount' ? (
          <>
            <View style={styles.amount}>
              <AppText variant="caption" color={colors.textSecondary}>
                Tổng số tiền
              </AppText>
              <AppText variant="amountL" fit accessibilityLiveRegion="polite">
                {formatCurrency(amount)}
              </AppText>
            </View>
            <TextField
              label="Nội dung"
              value={description}
              onChangeText={setDescription}
              placeholder="VD: Ăn tối, taxi, tiền phòng"
              maxLength={120}
              returnKeyType="done"
            />
            {/* Đang gõ nội dung thì nhường chỗ cho bàn phím của máy. */}
            {typing ? null : <Keypad value={amount} onChange={setAmount} />}
          </>
        ) : null}

        {step === 'split' ? (
          <>
            <View style={styles.summary}>
              <AppText variant="h2">{formatCurrency(amount)}</AppText>
              <AppText
                variant="body"
                color={colors.textSecondary}
                numberOfLines={1}
                style={styles.flex}
              >
                {description}
              </AppText>
            </View>
            {group ? (
              <SplitEditor
                total={amount}
                members={members}
                meId={meId}
                draft={draft}
                preview={preview}
                onChange={setDraft}
              />
            ) : load.error ? null : (
              <SkeletonList />
            )}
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
                  subtitle={s.userId === paidById ? 'Người trả' : undefined}
                  trailing={<AppText variant="bodyStrong">{formatCurrency(s.amount)}</AppText>}
                />
              ))}
            </Card>
          </>
        ) : null}
      </FadeIn>

      <Sheet
        visible={discarding}
        onClose={() => setDiscarding(false)}
        title={expenseId ? 'Bỏ các thay đổi?' : 'Bỏ khoản chi đang ghi?'}
      >
        <AppText variant="body" color={colors.textSecondary}>
          Những gì bạn vừa nhập sẽ không được lưu.
        </AppText>
        <Button title={expenseId ? 'Sửa tiếp' : 'Ghi tiếp'} onPress={() => setDiscarding(false)} />
        <Button
          variant="danger"
          title="Bỏ"
          onPress={() => {
            setDiscarding(false);
            router.back();
          }}
        />
      </Sheet>
      <Sheet visible={payerOpen} onClose={() => setPayerOpen(false)} title="Ai đã trả tiền?">
        {members.map((m) => (
          <ListRow
            key={m.id}
            leading={<Avatar id={m.id} name={m.displayName} />}
            title={m.id === meId ? `${m.displayName} (bạn)` : m.displayName}
            trailing={
              m.id === paidById ? (
                <AppText variant="captionStrong" color={colors.brandText}>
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'baseline', gap: space.lg },
  flex: { flex: 1 },
  amount: { alignItems: 'center', gap: space.xs, paddingVertical: space.lg },
});
