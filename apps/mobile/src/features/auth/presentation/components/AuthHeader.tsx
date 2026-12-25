import { StyleSheet, View } from 'react-native';
import { AppText } from '@/shared/components/AppText';
import { Tam, type TamMood } from '@/shared/components/Tam';
import { colors, space } from '@/shared/theme';

interface Props {
  title: string;
  subtitle: string;
  mood: TamMood;
}

/** Tám + lời chào dùng chung cho đăng nhập / đăng ký. */
export function AuthHeader({ title, subtitle, mood }: Props) {
  return (
    <View style={styles.wrap}>
      <Tam mood={mood} size={140} />
      <AppText variant="h1" align="center">
        {title}
      </AppText>
      <AppText variant="body" align="center" color={colors.textSecondary}>
        {subtitle}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.sm, marginTop: space.sm, marginBottom: space.lg },
});
