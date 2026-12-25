import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { toErrorMessage } from '@/core/error/errorMessage';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { RemoteImage } from '@/shared/components/RemoteImage';
import { colors, radius, space, themed } from '@/shared/theme';
import { pickPhoto, type PhotoSource } from '@/shared/utils/pickPhoto';

/** Đủ đọc chữ trên bill, thường dưới 500KB (server nhận tới 5MB). */
const BILL_MAX_WIDTH = 1280;

interface Props {
  uri: string | null;
  onChange: (uri: string | null) => void;
  onError: (message: string) => void;
}

/** Chụp hoặc chọn ảnh bill; chỉ giữ ảnh cục bộ, màn cha tải lên khi lưu khoản chi. */
export function BillPicker({ uri, onChange, onError }: Props) {
  const [picking, setPicking] = useState<PhotoSource | null>(null);
  const pick = async (source: PhotoSource) => {
    setPicking(source);
    try {
      const picked = await pickPhoto(source, { maxWidth: BILL_MAX_WIDTH });
      if (picked) onChange(picked);
    } catch (e) {
      onError(toErrorMessage(e));
    } finally {
      setPicking(null);
    }
  };

  if (uri)
    return (
      <View style={styles.wrap}>
        <RemoteImage uri={uri} style={styles.preview} accessibilityLabel="Ảnh bill đã chọn" />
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
            loading={picking === 'camera'}
            disabled={picking === 'library'}
            onPress={() => void pick('camera')}
          />
        </View>
        <View style={styles.flex}>
          <Button
            variant="secondary"
            icon="image"
            title="Chọn ảnh"
            loading={picking === 'library'}
            disabled={picking === 'camera'}
            onPress={() => void pick('library')}
          />
        </View>
      </View>
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    wrap: { gap: space.md },
    row: { flexDirection: 'row', gap: space.md },
    flex: { flex: 1 },
    preview: {
      width: '100%',
      height: 220,
      borderRadius: radius.md,
      backgroundColor: colors.subtle,
    },
  }),
);
