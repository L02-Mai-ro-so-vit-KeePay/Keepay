import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { colors, radius, space } from '@/shared/theme';
import { ReceiptArt } from '../components/ReceiptArt';

/** Màn đầu tiên khi chưa đăng nhập (thiết kế 01). */
export function WelcomeScreen() {
  const router = useRouter();
  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <SafeAreaView edges={['top']} style={styles.top}>
        <View style={styles.brand}>
          <View style={styles.logo}>
            <Feather name="file-text" size={20} color={colors.onBrand} />
          </View>
          <AppText variant="h2">
            Kee
            <AppText variant="h2" color={colors.brand}>
              Pay
            </AppText>
          </AppText>
        </View>
        <View style={styles.art}>
          <ReceiptArt />
        </View>
      </SafeAreaView>
      <SafeAreaView edges={['bottom']} style={styles.panel}>
        <AppText variant="h1" color={colors.onBrand}>
          Tiền bạc rõ ràng,{'\n'}
          <AppText variant="h1" color={colors.accent}>
            tình bạn nhẹ nhàng.
          </AppText>
        </AppText>
        <AppText variant="body" color={colors.positiveSoft}>
          Ghi chi tiêu nhóm, chia tiền và nhắc nợ không còn ngại ngùng.
        </AppText>
        <View style={styles.actions}>
          <Button variant="accent" title="Bắt đầu" onPress={() => router.replace('/register')} />
          <Button
            variant="ghostOnBrand"
            title="Tôi đã có tài khoản"
            onPress={() => router.replace('/login')}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  top: { flex: 1, paddingHorizontal: space.xl },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingTop: space.lg },
  logo: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand,
  },
  // Màn thấp thì hình bị cắt bớt thay vì đẩy nút ra ngoài.
  art: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  panel: {
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingTop: space.xxl,
    paddingBottom: space.lg,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    backgroundColor: colors.brand,
  },
  actions: { gap: space.xs, marginTop: space.sm },
});
