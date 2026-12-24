import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { OFFLINE_MESSAGE } from '@/core/error/errorMessage';
import { useRetryWhileOffline } from '../hooks/useRetryWhileOffline';
import { colors, space, themed } from '../theme';
import { AppText } from './AppText';
import { Button } from './Button';
import { Tam } from './Tam';

/** Cả app chưa mở được vì không hỏi được máy chủ; phiên đăng nhập vẫn còn nguyên. */
export function UnreachableView({ message, onRetry }: { message: string; onRetry: () => void }) {
  const offline = message === OFFLINE_MESSAGE;
  useRetryWhileOffline(offline, onRetry);
  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.box}>
        <Tam mood="wait" size={180} />
        <AppText variant="h2" align="center">
          {offline ? 'Chưa kết nối được' : 'Chưa mở được KeePay'}
        </AppText>
        <AppText variant="body" color={colors.textSecondary} align="center">
          {offline
            ? 'Kiểm tra Wi‑Fi hoặc 4G nhé. Có mạng lại là KeePay tự mở tiếp, bạn không phải đăng nhập lại.'
            : message}
        </AppText>
      </View>
      <Button title="Thử lại" icon="refresh-cw" onPress={onRetry} />
    </SafeAreaView>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    root: { flex: 1, padding: space.screen, backgroundColor: colors.canvas },
    box: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
  }),
);
