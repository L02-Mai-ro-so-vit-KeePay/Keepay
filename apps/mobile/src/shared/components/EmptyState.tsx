import { StyleSheet, View } from 'react-native';
import { colors, space } from '../theme';
import { AppText } from './AppText';
import { Tam, type TamMood } from './Tam';

interface Props {
  mood: TamMood;
  title: string;
  message?: string;
}

/** Trạng thái rỗng: nói rõ chưa có gì và gợi ý bước tiếp theo. */
export function EmptyState({ mood, title, message }: Props) {
  return (
    <View style={styles.box}>
      <Tam mood={mood} size={150} />
      <AppText variant="title" align="center">
        {title}
      </AppText>
      {message ? (
        <AppText variant="caption" color={colors.textSecondary} align="center">
          {message}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: space.sm, paddingVertical: space.lg },
});
