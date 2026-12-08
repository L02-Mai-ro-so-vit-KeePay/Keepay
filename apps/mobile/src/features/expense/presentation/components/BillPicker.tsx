import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Image, StyleSheet, View } from 'react-native';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { colors, radius, space } from '@/shared/theme';

/** Ảnh bill gửi lên tối đa 1280px, JPEG 0.7: đủ đọc chữ, thường dưới 500KB (server nhận tới 5MB). */
const BILL_MAX_WIDTH = 1280;
const BILL_QUALITY = 0.7;

async function shrink(uri: string, width: number) {
  const out = await manipulateAsync(
    uri,
    width > BILL_MAX_WIDTH ? [{ resize: { width: BILL_MAX_WIDTH } }] : [],
    { compress: BILL_QUALITY, format: SaveFormat.JPEG },
  );
  return out.uri;
}

interface Props {
  uri: string | null;
  onChange: (uri: string | null) => void;
  onError: (message: string) => void;
}

/** Chụp hoặc chọn ảnh bill; chỉ giữ ảnh cục bộ, màn cha tải lên khi lưu khoản chi. */
export function BillPicker({ uri, onChange, onError }: Props) {
  const pick = async (source: 'camera' | 'library') => {
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted)
          return onError('Cần quyền camera để chụp bill. Bạn có thể chọn ảnh có sẵn.');
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
      const res =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(opts)
          : await ImagePicker.launchImageLibraryAsync(opts);
      const asset = res.canceled ? undefined : res.assets[0];
      if (asset) onChange(await shrink(asset.uri, asset.width));
    } catch {
      onError('Không mở được ảnh, thử lại nhé.');
    }
  };

  if (uri)
    return (
      <View style={styles.wrap}>
        <Image source={{ uri }} style={styles.preview} accessibilityLabel="Ảnh bill đã chọn" />
        <Button
          variant="secondary"
          icon="x"
          title="Bỏ ảnh"
          compact
          onPress={() => onChange(null)}
        />
      </View>
    );
  return (
    <View style={styles.wrap}>
      <AppText variant="caption" color={colors.textSecondary}>
        Đính kèm bill giúp mọi người kiểm tra dễ hơn (không bắt buộc).
      </AppText>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Button
            variant="soft"
            icon="camera"
            title="Chụp bill"
            onPress={() => void pick('camera')}
          />
        </View>
        <View style={styles.flex}>
          <Button
            variant="secondary"
            icon="image"
            title="Chọn ảnh"
            onPress={() => void pick('library')}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  row: { flexDirection: 'row', gap: space.md },
  flex: { flex: 1 },
  preview: { width: '100%', height: 220, borderRadius: radius.md, backgroundColor: colors.subtle },
});
