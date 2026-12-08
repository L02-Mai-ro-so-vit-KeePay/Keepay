import { StyleSheet, View } from 'react-native';
import { colors, radius } from '../theme';
import { initialsOf } from '../utils/initials';
import { AppText } from './AppText';

const backgrounds = [
  colors.accent,
  colors.positiveSoft,
  colors.avatarLilac,
  colors.avatarSky,
  colors.negativeSoft,
];

/** Cùng một id luôn ra cùng một màu nền, để mỗi người dễ nhận ra trong mọi màn hình. */
function backgroundFor(id: string): string {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return backgrounds[h % backgrounds.length]!;
}

interface Props {
  id: string;
  name: string;
  size?: number;
}

/** Avatar chữ cái đầu; màu nền cố định theo id. */
export function Avatar({ id, name, size = 44 }: Props) {
  return (
    <View
      accessibilityLabel={name}
      style={[styles.base, { width: size, height: size, backgroundColor: backgroundFor(id) }]}
    >
      <AppText variant={size >= 44 ? 'captionStrong' : 'microAvatar'}>{initialsOf(name)}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
});
