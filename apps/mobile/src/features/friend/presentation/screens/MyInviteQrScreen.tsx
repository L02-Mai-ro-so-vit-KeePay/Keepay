import { buildInviteLink } from '@keepay/shared';
import * as Clipboard from 'expo-clipboard';
import { useCallback, useEffect, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { container } from '@/core/di/container';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { Skeleton } from '@/shared/components/Skeleton';
import { showToast } from '@/shared/components/Toast';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, space, themed } from '@/shared/theme';

/** QR chứa link mời keepay://invite/<mã>; quét bằng app KeePay là gửi được lời mời. */
export function MyInviteQrScreen() {
  const [me, setMe] = useState<{ name: string; code: string } | null>(null);
  const { error, run } = useAsyncAction();

  const reload = useCallback(
    () =>
      run(async () => {
        const p = await container.profile.get.execute();
        setMe({ name: p.displayName, code: p.inviteCode });
      }),
    [run],
  );
  useEffect(() => {
    void reload();
  }, [reload]);

  const link = me ? buildInviteLink(me.code) : '';

  return (
    <Screen
      header={<TopBar title="Mã QR của tôi" />}
      footer={
        me ? (
          <>
            <Button
              title="Chia sẻ link mời"
              icon="share-2"
              onPress={() =>
                void Share.share({
                  message: `Kết bạn với ${me.name} trên KeePay để chia tiền nhóm: ${link}`,
                })
              }
            />
            <Button
              title="Sao chép link"
              variant="secondary"
              icon="copy"
              onPress={async () => {
                await Clipboard.setStringAsync(link);
                showToast('Đã sao chép link mời');
              }}
            />
          </>
        ) : null
      }
    >
      <ErrorText message={error} onRetry={() => void reload()} />
      {me || !error ? (
        <Card>
          <View style={styles.center}>
            {me ? (
              <>
                <AppText variant="title">{me.name}</AppText>
                <View style={styles.qr}>
                  <QRCode value={link} size={220} ecl="M" color={colors.onAccent} />
                </View>
                <AppText variant="caption" color={colors.textSecondary}>
                  Mã mời
                </AppText>
                <AppText variant="h2" selectable>
                  {me.code}
                </AppText>
              </>
            ) : (
              <Skeleton height={300} />
            )}
          </View>
        </Card>
      ) : null}
      {me ? (
        <AppText variant="body" color={colors.textSecondary} align="center">
          Nhờ bạn bè mở KeePay › Bạn bè › dấu cộng › Quét mã QR. Bạn đồng ý lời mời thì hai người
          mới thành bạn.
        </AppText>
      ) : null}
    </Screen>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    center: { alignItems: 'center', gap: space.sm, paddingVertical: space.md },
    qr: { padding: space.md, backgroundColor: colors.paper, marginVertical: space.sm },
  }),
);
