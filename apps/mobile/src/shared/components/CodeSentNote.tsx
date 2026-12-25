import { StyleSheet, View } from 'react-native';
import { colors, radius, shadow, space, themed } from '../theme';
import { AppText } from './AppText';
import { Tam } from './Tam';

interface Props {
  /** Dòng nhỏ phía trên, ví dụ "Mã dùng trong 10 phút, đã gửi tới". */
  label: string;
  /** Nơi nhận mã, luôn nằm trên một dòng. */
  to: string;
}

/** Cho biết mã đã gửi đi đâu và nhắc tìm trong Thư rác, nơi Gmail hay xếp thư của KeePay. */
export function CodeSentNote({ label, to }: Props) {
  return (
    <View style={styles.wrap}>
      <View>
        <AppText variant="caption" color={colors.textSecondary} align="center">
          {label}
        </AppText>
        <AppText variant="title" align="center" fit ellipsizeMode="middle" minimumFontScale={0.7}>
          {to}
        </AppText>
      </View>
      <View style={styles.row}>
        <Tam mood="hello" size={76} />
        <View style={styles.bubble}>
          <View style={styles.tail} />
          <AppText variant="bodyStrong">Không thấy thư?</AppText>
          <View
            style={styles.hint}
            accessible
            accessibilityLabel="Thư hay lạc vào mục Thư rác, bạn ngó thử nha!"
          >
            <AppText variant="caption">Ngó thử mục</AppText>
            <View style={styles.spam}>
              <AppText variant="captionStrong">Thư rác</AppText>
            </View>
            <AppText variant="caption">nha!</AppText>
          </View>
        </View>
      </View>
    </View>
  );
}

const TAIL = 14;

const styles = themed(() =>
  StyleSheet.create({
    wrap: { gap: space.sm },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    bubble: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      paddingHorizontal: space.lg,
      paddingVertical: space.sm,
      gap: space.xs,
      ...shadow.card,
    },
    tail: {
      position: 'absolute',
      left: -TAIL / 2 + 1,
      top: '50%',
      width: TAIL,
      height: TAIL,
      marginTop: -TAIL / 2,
      borderRadius: 3,
      backgroundColor: colors.surface,
      transform: [{ rotate: '45deg' }],
    },
    hint: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.xs },
    spam: {
      backgroundColor: colors.accentTile,
      borderRadius: radius.full,
      paddingHorizontal: space.sm,
      paddingVertical: 1,
    },
  }),
);
