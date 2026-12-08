import type { TextStyle } from 'react-native';

/**
 * Be Vietnam Pro: mỗi độ đậm là một font family riêng (Android bỏ qua fontWeight với font tuỳ biến).
 * Tên khớp với key nạp bằng useFonts ở app/_layout.tsx.
 */
export const fonts = {
  regular: 'BeVietnamPro_400Regular',
  semiBold: 'BeVietnamPro_600SemiBold',
  bold: 'BeVietnamPro_700Bold',
  extraBold: 'BeVietnamPro_800ExtraBold',
} as const;

const style = (fontFamily: string, fontSize: number, lineHeight: number, letterSpacing = 0) =>
  ({ fontFamily, fontSize, lineHeight, letterSpacing }) satisfies TextStyle;

/** 14 text style của Figma. Nội dung đọc tối thiểu 14px; 11–12px chỉ cho nhãn tab và avatar. */
export const type = {
  amountXL: style(fonts.extraBold, 56, 64, -2),
  amountL: style(fonts.extraBold, 44, 52, -1.5),
  h1: style(fonts.extraBold, 32, 40, -1),
  h2: style(fonts.extraBold, 24, 30),
  h3: style(fonts.extraBold, 20, 26),
  title: style(fonts.bold, 17, 24),
  bodyStrong: style(fonts.semiBold, 16, 24),
  body: style(fonts.regular, 16, 24),
  button: style(fonts.bold, 17, 24),
  labelSmall: style(fonts.semiBold, 15, 20),
  captionStrong: style(fonts.bold, 14, 20),
  caption: style(fonts.regular, 14, 20),
  microAvatar: style(fonts.extraBold, 12, 16),
  microLabel: style(fonts.semiBold, 11, 14),
} as const;

export type TypeVariant = keyof typeof type;
