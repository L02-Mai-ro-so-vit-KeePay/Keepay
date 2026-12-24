import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { toErrorMessage } from '@/core/error/errorMessage';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { Card } from '@/shared/components/Card';
import { ErrorText, Screen } from '@/shared/components/Screen';
import { TextField } from '@/shared/components/TextField';
import { TopBar } from '@/shared/components/TopBar';
import { colors, radius, space, themed } from '@/shared/theme';
import { readInviteCode } from '../../domain/usecases/friend.usecases';

/**
 * Giải thích trước khi xin quyền camera; bị từ chối thì vẫn nhập mã tay được,
 * nên tính năng không bao giờ bị chặn hoàn toàn.
 */
export function ScanInviteScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [manual, setManual] = useState('');
  const [error, setError] = useState<string | null>(null);
  // onBarcodeScanned bắn nhiều lần mỗi giây; đọc được mã rồi thì bỏ qua các lần sau.
  const done = useRef(false);

  const open = (raw: string) => {
    if (done.current) return;
    try {
      const code = readInviteCode(raw);
      done.current = true;
      router.replace(`/invite/${code}`);
    } catch (e) {
      setError(toErrorMessage(e));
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
            onBarcodeScanned={({ data }) => open(data)}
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
        title="Tìm"
        icon="search"
        variant="secondary"
        disabled={!manual.trim()}
        onPress={() => open(manual)}
      />
    </Screen>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    camera: {
      height: 320,
      borderRadius: radius.lg,
      overflow: 'hidden',
      backgroundColor: colors.night,
    },
    explain: { gap: space.sm },
  }),
);
