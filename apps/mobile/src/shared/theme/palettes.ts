/**
 * Màu từ Figma "KeePay Design System v2" và bản tối tương ứng.
 * Xanh = tiền nhận & hành động chính, vàng = điểm nhấn, cam = tạo mới & tiền phải trả.
 */
const light = {
  brand: '#24624F',
  brandStrong: '#1B4C3D',
  brandSoft: '#2C735D',
  /** Màu chủ đạo dùng làm chữ hoặc icon trên nền màn hình và thẻ. */
  brandText: '#24624F',
  onBrand: '#FFFFFF',
  onBrandSoft: '#DDE9E0',

  /** Tiền nhận về và trạng thái đã xong; không đổi theo màu chủ đạo. */
  positive: '#24624F',
  positiveSoft: '#DDE9E0',
  negative: '#A84016',
  negativeSoft: '#F8DCC8',

  accent: '#F4C55C',
  accentSoft: '#FCE9B8',
  accentTile: '#F4C55C',
  action: '#E8794A',
  /** Chữ trên nền vàng, cam và nền trắng cố định của mã QR. */
  onAccent: '#16241F',

  ink: '#16241F',
  textSecondary: '#55655E',
  disabled: '#DAD9CF',
  subtle: '#ECEBE2',
  canvas: '#F7F6EF',
  surface: '#FFFFFF',

  /** Nền của mục đang chọn (chip, tab), luôn ngược với nền màn hình. */
  inverse: '#16241F',
  onInverse: '#FFFFFF',

  /** Thanh điều hướng nổi và toast: tối ở cả hai chế độ. */
  bar: '#16241F',
  onBarMuted: '#DAD9CF',
  /** Nền sau ảnh và camera. */
  night: '#16241F',
  /** Mã QR và logo ngân hàng luôn cần nền trắng để máy quét đọc được. */
  paper: '#FFFFFF',

  avatarMint: '#DDE9E0',
  avatarPeach: '#F8DCC8',
  avatarLilac: '#E4D8EE',
  avatarSky: '#D5E3F1',

  scrim: 'rgba(22, 36, 31, 0.45)',
};

export type Palette = Record<keyof typeof light, string>;
export type ColorName = keyof Palette;

const dark: Palette = {
  ...light,
  brand: '#27705B',
  brandStrong: '#1D5646',
  brandSoft: '#348A71',
  brandText: '#8FD3B8',

  positive: '#8FD3B8',
  positiveSoft: '#1E3A30',
  negative: '#F5A784',
  negativeSoft: '#45281B',

  accentSoft: '#40351A',
  accentTile: '#54441C',

  ink: '#EEF2EC',
  textSecondary: '#A7B5AD',
  disabled: '#42514A',
  subtle: '#27352F',
  canvas: '#0F1814',
  surface: '#1A2621',

  inverse: '#EEF2EC',
  onInverse: '#16241F',
  bar: '#24332C',

  scrim: 'rgba(0, 0, 0, 0.6)',
};

type Brand = Pick<Palette, 'brand' | 'brandStrong' | 'brandSoft' | 'brandText' | 'onBrandSoft'>;

/** Màu chủ đạo người dùng chọn được; `green` là màu gốc của KeePay. */
const accents = {
  green: { light: {}, dark: {} },
  purple: {
    light: {
      brand: '#54328F',
      brandStrong: '#402472',
      brandSoft: '#6844A8',
      brandText: '#54328F',
      onBrandSoft: '#E9E0F5',
    },
    dark: {
      brand: '#6844A8',
      brandStrong: '#4C2F80',
      brandSoft: '#7D59BD',
      brandText: '#CDB6F2',
      onBrandSoft: '#E9E0F5',
    },
  },
  ocean: {
    light: {
      brand: '#1F5A8A',
      brandStrong: '#17466C',
      brandSoft: '#2D6FA5',
      brandText: '#1F5A8A',
      onBrandSoft: '#DCE8F3',
    },
    dark: {
      brand: '#2A6AA0',
      brandStrong: '#1C4C75',
      brandSoft: '#3B80BA',
      brandText: '#A3CCF0',
      onBrandSoft: '#DCE8F3',
    },
  },
} satisfies Record<string, Record<'light' | 'dark', Partial<Brand>>>;

export type Scheme = 'light' | 'dark';
export type BrandName = keyof typeof accents;
export const BRAND_NAMES = Object.keys(accents) as BrandName[];

export const paletteOf = (scheme: Scheme, brand: BrandName): Palette => ({
  ...(scheme === 'dark' ? dark : light),
  ...accents[brand][scheme],
});
