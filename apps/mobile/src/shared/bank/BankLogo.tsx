import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { colors, radius, themed } from '../theme';
import { bankLogos } from './logos';

export function BankLogo({ bin, size = 40 }: { bin: string; size?: number }) {
  const logo = bankLogos[bin];
  return (
    <View style={[styles.base, { width: size, height: size }]}>
      {logo ? (
        <Image
          source={logo}
          style={styles.image}
          contentFit="contain"
          transition={150}
          accessible={false}
        />
      ) : (
        <MaterialCommunityIcons name="bank-outline" size={size / 2} color={colors.onAccent} />
      )}
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    base: {
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.subtle,
      backgroundColor: colors.paper,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    image: { width: '100%', height: '100%' },
  }),
);
