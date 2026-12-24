import { useRouter } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import appIcon from '../../../../../assets/icon.png';
import { AppText } from '@/shared/components/AppText';
import { Button } from '@/shared/components/Button';
import { Tam } from '@/shared/components/Tam';
import { colors, radius, space, themed } from '@/shared/theme';

/** Màn đầu tiên khi chưa đăng nhập (thiết kế 01). */
export function WelcomeScreen() {
  const router = useRouter();
  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.top}>
        <View style={styles.brand}>
          <Image source={appIcon} style={styles.logo} accessible={false} />
          <AppText variant="h2">
            Kee
            <AppText variant="h2" color={colors.brandText}>
              Pay
            </AppText>
          </AppText>
        </View>
        <View style={styles.art}>
          <View style={styles.sun} />
          <Tam mood="hello" size={300} />
        </View>
      </SafeAreaView>
      <SafeAreaView edges={['bottom']} style={styles.panel}>
        <AppText variant="h1" color={colors.onBrand}>
          Tiền bạc rõ ràng,{'\n'}
          <AppText variant="h1" color={colors.accent}>
            tình bạn nhẹ nhàng.
          </AppText>
        </AppText>
        <AppText variant="body" color={colors.onBrandSoft}>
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

const styles = themed(() =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.canvas },
    top: { flex: 1, paddingHorizontal: space.xl },
    brand: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingTop: space.lg },
    logo: {
      width: 40,
      height: 40,
      borderRadius: radius.sm,
    },
    // Màn thấp thì hình bị cắt bớt thay vì đẩy nút ra ngoài.
    art: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    sun: {
      position: 'absolute',
      width: 260,
      height: 260,
      borderRadius: radius.full,
      backgroundColor: colors.accentSoft,
    },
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
  }),
);
