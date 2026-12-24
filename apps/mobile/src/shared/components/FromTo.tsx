import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { colors, space, type TypeVariant } from '../theme';
import { AppText } from './AppText';

interface Props {
  from: string;
  to: string;
  variant?: TypeVariant;
}

/** "Bình → An". Mũi tên là icon vì ký tự mũi tên của font nằm thấp hơn hàng chữ. */
export function FromTo({ from, to, variant = 'title' }: Props) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${from} chuyển cho ${to}`}>
      <AppText variant={variant} numberOfLines={1} style={styles.name}>
        {from}
      </AppText>
      <Feather name="arrow-right" size={16} color={colors.textSecondary} />
      <AppText variant={variant} numberOfLines={1} style={styles.name}>
        {to}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  name: { flexShrink: 1 },
});
