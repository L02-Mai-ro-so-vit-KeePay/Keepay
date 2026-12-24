import { presetOfAvatarUrl } from '@keepay/shared';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { usePhoto } from '../avatar/photos';
import { presetImages } from '../avatar/presets';
import { mascots } from '../mascot/mascots';
import { colors, radius } from '../theme';
import { initialsOf } from '../utils/initials';
import { pickById } from '../utils/pickById';
import { AppText } from './AppText';

const backgrounds = [
  colors.accent,
  colors.avatarMint,
  colors.avatarLilac,
  colors.avatarSky,
  colors.avatarPeach,
];

/** Ghép linh vật với màu nền để hai người trùng linh vật vẫn thường khác màu. */
const looks = mascots.flatMap((svg) => backgrounds.map((background) => ({ svg, background })));

interface Props {
  id: string;
  name: string;
  size?: number;
  /** Nhóm dùng chữ cái đầu của tên; người dùng linh vật. */
  kind?: 'person' | 'group';
}

/** Ảnh người dùng tự đặt; chưa có thì cố định theo id: linh vật cho người, chữ cái đầu trên nền màu cho nhóm. */
export function Avatar({ id, name, size = 44, kind = 'person' }: Props) {
  const photo = usePhoto(id);
  const preset = photo ? presetOfAvatarUrl(photo) : null;
  const look = kind === 'person' ? pickById(id, looks) : null;
  const backgroundColor = look ? look.background : pickById(id, backgrounds);
  return (
    <View
      accessibilityLabel={name}
      style={[styles.base, { width: size, height: size, backgroundColor }]}
    >
      {look ? (
        <SvgXml xml={look.svg} width={size} height={size} />
      ) : (
        <AppText variant={size >= 44 ? 'captionStrong' : 'microAvatar'} color={colors.onAccent}>
          {initialsOf(name)}
        </AppText>
      )}
      {/* Đè lên linh vật: đang tải hoặc lỗi mạng thì vẫn thấy linh vật. */}
      {photo ? (
        <Image
          source={preset ? presetImages[preset] : photo}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          accessible={false}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
