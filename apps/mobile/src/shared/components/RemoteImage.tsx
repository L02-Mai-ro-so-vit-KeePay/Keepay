import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  View,
  type ImageResizeMode,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors } from '../theme';

interface Props {
  uri: string;
  style: StyleProp<ViewStyle>;
  resizeMode?: ImageResizeMode;
  /** Màu vòng xoay, đổi khi ảnh nằm trên nền tối. */
  tint?: string;
  accessibilityLabel?: string;
}

/** Ảnh tải từ mạng: có vòng xoay khi đang tải và dấu báo khi tải hỏng. */
export function RemoteImage({ uri, style, resizeMode = 'cover', tint, accessibilityLabel }: Props) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const color = tint ?? colors.textSecondary;
  return (
    <View style={[styles.box, style]}>
      <Image
        source={{ uri }}
        style={StyleSheet.absoluteFill}
        resizeMode={resizeMode}
        accessibilityLabel={accessibilityLabel}
        onLoad={() => setState('ready')}
        onError={() => setState('failed')}
      />
      {state === 'loading' ? <ActivityIndicator color={color} /> : null}
      {state === 'failed' ? (
        <Feather name="image" size={24} color={color} accessibilityLabel="Không tải được ảnh" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
