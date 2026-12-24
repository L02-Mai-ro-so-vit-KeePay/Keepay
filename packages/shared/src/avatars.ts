/** Bộ avatar có sẵn trong app; mỗi nhóm có 10 hình, tên file là `<nhóm>-<số 2 chữ số>`. */
export const AVATAR_SETS = [
  { id: 'tam', name: 'Hội Tám' },
  { id: 'animal', name: 'Con vật' },
  { id: 'people', name: 'Người' },
  { id: 'cartoon', name: 'Hoạt hình' },
  { id: 'hero', name: 'Siêu anh hùng' },
  { id: 'beast', name: 'Thú siêu hùng' },
  { id: 'anime', name: 'Anime' },
  { id: 'adventure', name: 'Phiêu lưu' },
] as const;

export type AvatarSetId = (typeof AVATAR_SETS)[number]['id'];

const PER_SET = 10;

export const avatarsOf = (set: AvatarSetId): string[] =>
  Array.from({ length: PER_SET }, (_, i) => `${set}-${String(i + 1).padStart(2, '0')}`);

const all = new Set(AVATAR_SETS.flatMap((s) => avatarsOf(s.id)));
export const isAvatarPreset = (value: string): boolean => all.has(value);

const PREFIX = 'preset:';

/** `avatarUrl` của hình có sẵn không phải link: app tự tra ra hình, bản cũ không hiểu thì hiện linh vật. */
export const presetAvatarUrl = (preset: string): string => PREFIX + preset;

export function presetOfAvatarUrl(url: string): string | null {
  const preset = url.startsWith(PREFIX) ? url.slice(PREFIX.length) : '';
  return isAvatarPreset(preset) ? preset : null;
}
