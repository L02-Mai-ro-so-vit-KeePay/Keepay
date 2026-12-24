/**
 * Design tokens từ Figma "KeePay Design System v2" (page Design System → Foundations).
 * Quy ước màu: xanh = tiền nhận & hành động chính, vàng = điểm nhấn trên nền xanh,
 * cam = tạo mới & tiền phải trả. Màn hình chỉ dùng token, không hard-code mã màu.
 */
export const colors = {
  brand: '#24624F',
  brandStrong: '#1B4C3D',
  brandSoft: '#2C735D',
  positiveSoft: '#DDE9E0',

  accent: '#F4C55C',
  accentSoft: '#FCE9B8',
  action: '#E8794A',
  negativeSoft: '#F8DCC8',
  negative: '#B8481C',

  ink: '#16241F',
  textSecondary: '#55655E',
  disabled: '#DAD9CF',
  subtle: '#ECEBE2',
  canvas: '#F7F6EF',
  surface: '#FFFFFF',

  avatarLilac: '#E4D8EE',
  avatarSky: '#D5E3F1',

  onBrand: '#FFFFFF',
  scrim: 'rgba(22, 36, 31, 0.45)',
} as const;

/** Thang 4pt. Lề màn hình 20, giữa các thẻ 8–12, giữa các khối nội dung 24–32. */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  screen: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  huge: 48,
} as const;

/** Ô nhỏ 12, ô nhập 18, thẻ 24, thẻ lớn 28–36, nút & chip bo tròn hoàn toàn. */
export const radius = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 28,
  xxl: 36,
  full: 999,
} as const;

/** Nút và ô nhập cao 56; vùng chạm tối thiểu 44. */
export const size = {
  control: 56,
  touch: 44,
} as const;

export const shadow = {
  card: {
    shadowColor: colors.ink,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  floating: {
    shadowColor: colors.ink,
    shadowOpacity: 0.18,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
} as const;
