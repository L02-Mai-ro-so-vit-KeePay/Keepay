import { paletteOf, type BrandName, type Palette, type Scheme } from './palettes';

const live: Palette = paletteOf('light', 'green');
let version = 0;

/**
 * Màu của giao diện đang chọn. Đọc trong lúc vẽ hoặc trong `themed`; hằng số ở đầu file sẽ giữ màu cũ
 * khi người dùng đổi giao diện.
 */
export const colors: Readonly<Palette> = live;

export function applyPalette(scheme: Scheme, brand: BrandName): void {
  Object.assign(live, paletteOf(scheme, brand));
  version += 1;
}

/** Style hay bảng màu phụ thuộc giao diện: dựng lại ở lần đọc đầu tiên sau khi đổi. */
export function themed<T extends object>(build: () => T): T {
  let built: { version: number; value: T } | null = null;
  const current = () => {
    if (built?.version !== version) built = { version, value: build() };
    return built.value;
  };
  return new Proxy({} as T, { get: (_, key) => Reflect.get(current(), key) });
}
