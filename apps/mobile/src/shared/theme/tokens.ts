import { colors, themed } from './themed';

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

export const shadow = themed(() => ({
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
}));
