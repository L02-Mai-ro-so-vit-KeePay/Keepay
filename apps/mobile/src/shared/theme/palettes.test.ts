import { describe, expect, it } from 'vitest';
import { BRAND_NAMES, paletteOf, type ColorName, type Scheme } from './palettes';
import { applyPalette, colors, themed } from './themed';

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/** Chữ trên nền, theo cách các component đang dùng. */
const PAIRS: [ColorName, ColorName][] = [
  ['ink', 'canvas'],
  ['ink', 'surface'],
  ['ink', 'subtle'],
  ['ink', 'accentSoft'],
  ['ink', 'accentTile'],
  ['ink', 'positiveSoft'],
  ['ink', 'negativeSoft'],
  ['textSecondary', 'canvas'],
  ['textSecondary', 'surface'],
  ['textSecondary', 'subtle'],
  ['brandText', 'canvas'],
  ['brandText', 'surface'],
  ['brandText', 'positiveSoft'],
  ['positive', 'surface'],
  ['positive', 'positiveSoft'],
  ['negative', 'canvas'],
  ['negative', 'surface'],
  ['negative', 'negativeSoft'],
  ['onBrand', 'brand'],
  ['onBrandSoft', 'brand'],
  ['onBrandSoft', 'brandStrong'],
  ['accent', 'brandStrong'],
  ['onAccent', 'accent'],
  ['onAccent', 'action'],
  ['onAccent', 'avatarMint'],
  ['onInverse', 'inverse'],
  ['onBarMuted', 'bar'],
];

describe('độ tương phản chữ đạt WCAG AA (4,5:1)', () => {
  const cases = (['light', 'dark'] as Scheme[]).flatMap((s) =>
    BRAND_NAMES.map((b) => [s, b] as const),
  );
  it.each(cases)('%s, màu %s', (scheme, brand) => {
    const p = paletteOf(scheme, brand);
    const low = PAIRS.filter(([fg, bg]) => contrast(p[fg], p[bg]) < 4.5).map(
      ([fg, bg]) => `${fg}/${bg} ${contrast(p[fg], p[bg]).toFixed(2)}`,
    );
    expect(low).toEqual([]);
  });
});

describe('themed', () => {
  it('dựng lại style theo màu mới sau khi đổi giao diện', () => {
    const styles = themed(() => ({ box: { color: colors.canvas } }));
    const before = styles.box;
    expect(styles.box).toBe(before);
    applyPalette('dark', 'green');
    expect(styles.box.color).toBe(paletteOf('dark', 'green').canvas);
    applyPalette('light', 'green');
    expect(styles.box).toEqual(before);
  });
});
