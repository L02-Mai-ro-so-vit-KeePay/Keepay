import { Text, type TextProps } from 'react-native';
import { colors, type, type TypeVariant } from '../theme';

interface Props extends TextProps {
  variant?: TypeVariant;
  color?: string;
  align?: 'left' | 'center' | 'right';
  /** Giữ trên một dòng, tự thu nhỏ chữ nếu thiếu chỗ (dùng cho số tiền lớn). */
  fit?: boolean;
}

/** Text dùng text style của design system; mặc định Body/Regular màu mực. */
export function AppText({
  variant = 'body',
  color = colors.ink,
  align,
  fit,
  style,
  ...rest
}: Props) {
  return (
    <Text
      numberOfLines={fit ? 1 : undefined}
      adjustsFontSizeToFit={fit}
      maxFontSizeMultiplier={fit ? 1.3 : undefined}
      style={[type[variant], { color, textAlign: align }, style]}
      {...rest}
    />
  );
}
