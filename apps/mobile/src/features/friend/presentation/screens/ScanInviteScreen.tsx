import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { container } from '@/core/di/container';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { TextField } from '@/shared/components/TextField';
import { showToast } from '@/shared/components/Toast';
import { TopBar } from '@/shared/components/TopBar';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { colors, radius, space } from '@/shared/theme';

/**
 * Giải thích trước khi xin quyền camera; bị từ chối thì vẫn nhập mã tay được,
 * nên tính năng không bao giờ bị chặn hoàn toàn.
 */
export function ScanInviteScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [manual, setManual] = useState('');
  const { loading, error, run } = useAsyncAction();
  // onBarcodeScanned bắn nhiều lần mỗi giây; khoá lại trong lúc đang gửi.
  const busy = useRef(false);

  const accept = async (raw: string) => {
    if (busy.current) return;
    busy.current = true;
    const friend = await run(() => container.friend.acceptInvite.execute(raw));
    if (friend) {
      showToast(`Đã kết bạn với ${friend.displayName}`);
      router.back();
    } else {
      busy.current = false;
    }
  };

  const granted = permission?.granted;
  return (
    <Screen header={<TopBar title="Quét mã kết bạn" />}>
      {granted ? (
        <View style={styles.camera}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={({ data }) => void accept(data)}
          />
        </View>
      ) : (
        <Card tone="accent">
          <View style={styles.explain}>
            <AppText variant="title">Cho phép dùng camera?</AppText>
            <AppText variant="body" color={colors.textSecondary}>
              KeePay chỉ dùng camera để quét mã QR kết bạn và chụp hoá đơn. Ảnh không được lưu khi
              quét mã.
            </AppText>
            {permission && !permission.canAskAgain ? (
              <Button
                variant="secondary"
                title="Mở Cài đặt để bật camera"
                onPress={() => void Linking.openSettings()}
              />
            ) : (
              <Button title="Cho phép camera" onPress={() => void requestPermission()} />
            )}
          </View>
        </Card>
      )}
      <ErrorText message={error} />
      <AppText variant="captionStrong" color={colors.textSecondary}>
        Hoặc nhập mã mời
      </AppText>
      <TextField
        label="Mã mời (8 ký tự)"
        value={manual}
        onChangeText={setManual}
        autoCapitalize="characters"
        placeholder="VD: 3F9A2C1B"
      />
      <Button
        title="Kết bạn"
        variant="secondary"
        loading={loading}
        onPress={() => void accept(manual)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  camera: {
    height: 320,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.ink,
  },
  explain: { gap: space.sm },
});
