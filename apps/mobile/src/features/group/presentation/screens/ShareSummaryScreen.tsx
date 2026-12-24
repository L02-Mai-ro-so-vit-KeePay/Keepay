import { buildVietQrPayload } from '@keepay/shared';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { container } from '@/core/di/container';
import { useAppSelector } from '@/core/store/hooks';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { SkeletonList } from '@/shared/components/Skeleton';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, radius, space } from '@/shared/theme';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import { VietQRViewer } from '@/shared/vietqr/VietQRViewer';
import { shareSummary, type ShareSummary } from '../../domain/shareSummary';

interface Data {
  groupName: string;
  total: number;
  names: Record<string, string>;
  summary: ShareSummary;
  hasPending: boolean;
  /** QR không kèm số tiền: mỗi người tự nhập phần của mình khi quét. */
  myQr: { payload: string; holder: string } | null;
}

/** L2: ảnh tổng kết công nợ có QR nhận tiền, gửi qua Zalo/Messenger bằng share sheet hệ thống. */
export function ShareSummaryScreen({ groupId }: { groupId: string }) {
  const meId = useAppSelector((s) => s.auth.user?.id) ?? '';
  const [data, setData] = useState<Data | null>(null);
  const card = useRef<View>(null);
  const load = useAsyncAction();
  const share = useAsyncAction();

  const reload = useCallback(
    () =>
      load.run(async () => {
        const [g, balances, expenses, profile] = await Promise.all([
          container.group.detail.execute(groupId),
          container.group.balances.execute(groupId),
          container.expense.list.execute(groupId),
          container.profile.get.execute(),
        ]);
        const summary = shareSummary(balances.payable, meId);
        const bank = profile.bankAccount;
        setData({
          groupName: g.name,
          total: expenses.reduce((s, e) => s + e.amount, 0),
          names: Object.fromEntries(g.members.map((m) => [m.id, m.displayName])),
          summary,
          hasPending: balances.pending.length > 0,
          myQr:
            bank && summary.owedToMe > 0
              ? {
                  payload: buildVietQrPayload({
                    bankBin: bank.bankBin,
                    accountNumber: bank.accountNumber,
                    message: `KeePay ${g.name}`,
                  }),
                  holder: bank.accountHolder,
                }
              : null,
        });
      }),
    [groupId, meId, load.run],
  );
  useEffect(() => {
    void reload();
  }, [reload]);

  const shareImage = () =>
    share.run(async () => {
      if (!(await Sharing.isAvailableAsync())) throw new Error('Máy này không hỗ trợ chia sẻ ảnh');
      const uri = await captureRef(card, { format: 'png', quality: 1 });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Gửi tổng kết nhóm' });
    });

  const name = (id: string) => data?.names[id] ?? '?';

  return (
    <Screen
      header={<TopBar title="Chia sẻ tổng kết" />}
      footer={
        data ? (
          <Button
            icon="share-2"
            title="Gửi qua Zalo, Messenger…"
            loading={share.loading}
            onPress={() => void shareImage()}
          />
        ) : undefined
      }
    >
      <ErrorText
        message={load.error ?? share.error}
        onRetry={load.error ? () => void reload() : undefined}
      />
      {!data ? load.loading ? <SkeletonList /> : null : null}
      {data ? (
        <View ref={card} collapsable={false} style={styles.card}>
          <AppText variant="captionStrong" color={colors.accent}>
            KeePay
          </AppText>
          <AppText variant="h2" color={colors.onBrand}>
            {data.groupName}
          </AppText>
          <AppText variant="caption" color={colors.positiveSoft}>
            Tổng chi {formatCurrency(data.total)}
          </AppText>
          <View style={styles.sheet}>
            {data.summary.lines.length === 0 ? (
              <AppText variant="bodyStrong">
                {data.hasPending
                  ? 'Không còn khoản cần chuyển, đang chờ xác nhận.'
                  : 'Mọi người đã huề, không ai nợ ai.'}
              </AppText>
            ) : (
              data.summary.lines.map((l) => (
                <View key={`${l.fromUserId}-${l.toUserId}`} style={styles.line}>
                  <AppText variant="body" style={styles.flex} numberOfLines={1}>
                    {name(l.fromUserId)} → {name(l.toUserId)}
                  </AppText>
                  <AppText variant="bodyStrong">{formatCurrency(l.amount)}</AppText>
                </View>
              ))
            )}
            {data.myQr ? (
              <View style={styles.qr}>
                <VietQRViewer value={data.myQr.payload} size={180} />
                <AppText variant="captionStrong" align="center">
                  Quét để trả {data.myQr.holder}
                </AppText>
                <AppText variant="caption" color={colors.textSecondary} align="center">
                  Nhập đúng phần của bạn ở dòng trên khi chuyển
                </AppText>
              </View>
            ) : null}
          </View>
        </View>
      ) : null}
      {data && data.summary.owedToMe > 0 && !data.myQr ? (
        <AppText variant="caption" color={colors.textSecondary} align="center">
          Thêm tài khoản ngân hàng ở mục Tôi để ảnh có mã QR nhận tiền.
        </AppText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.brand,
    borderRadius: radius.xl,
    padding: space.xl,
    gap: space.xs,
  },
  sheet: {
    marginTop: space.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.sm,
  },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
  qr: { marginTop: space.md, gap: space.xs },
});
