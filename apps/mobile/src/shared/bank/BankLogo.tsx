import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { colors, radius } from '../theme';
import { bankLogos } from './logos';

export function BankLogo({ bin, size = 40 }: { bin: string; size?: number }) {
  const logo = bankLogos[bin];
  return (
    <View style={[styles.base, { width: size, height: size }]}>
      {logo ? (
        <Image source={logo} style={styles.image} contentFit="contain" accessible={false} />
      ) : (
        <MaterialCommunityIcons name="bank-outline" size={size / 2} color={colors.ink} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.subtle,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
});
