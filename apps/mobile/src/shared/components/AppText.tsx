import { Text, type TextProps } from 'react-native';
import { colors, type, type TypeVariant } from '../theme';

interface Props extends TextProps {
  variant?: TypeVariant;
  color?: string;
  align?: 'left' | 'center' | 'right';
}

/** Text dùng text style của design system; mặc định Body/Regular màu mực. */
export function AppText({ variant = 'body', color = colors.ink, align, style, ...rest }: Props) {
  return <Text style={[type[variant], { color, textAlign: align }, style]} {...rest} />;
}
