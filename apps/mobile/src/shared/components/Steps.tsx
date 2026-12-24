import { StyleSheet, View } from 'react-native';
import { colors, radius, space, themed } from '../theme';
import { AppText } from './AppText';

/** Việc cần làm theo thứ tự, đánh số để người dùng biết đang ở bước nào. */
export function Steps({ items }: { items: string[] }) {
  return (
    <View style={styles.list}>
      {items.map((text, i) => (
        <View key={text} style={styles.row}>
          <View style={styles.number}>
            <AppText variant="captionStrong">{i + 1}</AppText>
          </View>
          <AppText variant="body" style={styles.text}>
            {text}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    list: { gap: space.sm },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    number: {
      width: 28,
      height: 28,
      borderRadius: radius.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accentSoft,
    },
    text: { flex: 1 },
  }),
);
