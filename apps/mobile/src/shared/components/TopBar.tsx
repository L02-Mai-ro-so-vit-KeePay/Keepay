import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, space } from '../theme';
import { AppText } from './AppText';
import { IconButton } from './IconButton';

interface Props {
  title?: string;
  right?: ReactNode;
  /** Mặc định quay lại màn trước; truyền null để ẩn nút. */
  onBack?: (() => void) | null;
}

/** Thanh trên 64px: nút quay lại tròn, tiêu đề giữa, khe hành động bên phải. */
export function TopBar({ title, right, onBack }: Props) {
  const router = useRouter();
  const back = onBack === undefined ? () => router.back() : onBack;
  return (
    <View style={styles.bar}>
      <View style={styles.side}>
        {back ? (
          <IconButton accessibilityLabel="Quay lại" onPress={back}>
            <Feather name="chevron-left" size={24} color={colors.ink} />
          </IconButton>
        ) : null}
      </View>
      <AppText variant="title" align="center" numberOfLines={1} style={styles.title}>
        {title ?? ''}
      </AppText>
      <View style={[styles.side, styles.right]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: 64,
    paddingHorizontal: space.screen,
    flexDirection: 'row',
    alignItems: 'center',
  },
  side: { width: 56 },
  right: { alignItems: 'flex-end' },
  title: { flex: 1 },
});
