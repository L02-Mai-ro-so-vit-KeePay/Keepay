import { BRAND_NAMES, type BrandName, type Scheme } from '@/shared/theme/palettes';

export const THEME_MODES = ['system', 'light', 'dark'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

export interface ThemePreference {
  mode: ThemeMode;
  brand: BrandName;
}

export const DEFAULT_THEME: ThemePreference = { mode: 'system', brand: 'green' };

/** Bản lưu hỏng hoặc của phiên bản khác thì phần nào không hiểu sẽ về mặc định. */
export function parseTheme(raw: string | null): ThemePreference {
  if (!raw) return DEFAULT_THEME;
  try {
    const saved = JSON.parse(raw) as Partial<Record<keyof ThemePreference, unknown>> | null;
    return {
      mode: THEME_MODES.find((m) => m === saved?.mode) ?? DEFAULT_THEME.mode,
      brand: BRAND_NAMES.find((b) => b === saved?.brand) ?? DEFAULT_THEME.brand,
    };
  } catch {
    return DEFAULT_THEME;
  }
}

export const schemeOf = (mode: ThemeMode, system: string | null | undefined): Scheme =>
  mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;

export const MODE_NAMES: Record<ThemeMode, string> = {
  system: 'Theo máy',
  light: 'Sáng',
  dark: 'Tối',
};
export const BRAND_LABELS: Record<BrandName, string> = {
  green: 'Xanh KeePay',
  purple: 'Tím Tám',
  ocean: 'Xanh biển',
};
export const themeLabel = ({ mode, brand }: ThemePreference): string =>
  `${MODE_NAMES[mode]}, ${BRAND_LABELS[brand]}`;
