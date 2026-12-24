import { describe, expect, it } from 'vitest';
import {
  AVATAR_SETS,
  avatarsOf,
  isAvatarPreset,
  presetAvatarUrl,
  presetOfAvatarUrl,
} from './avatars';

describe('avatar có sẵn', () => {
  it('có 80 hình, không trùng mã', () => {
    const ids = AVATAR_SETS.flatMap((s) => avatarsOf(s.id));
    expect(new Set(ids).size).toBe(80);
    expect(ids.every(isAvatarPreset)).toBe(true);
  });

  it('đổi qua lại giữa mã hình và avatarUrl', () => {
    expect(presetOfAvatarUrl(presetAvatarUrl('tam-03'))).toBe('tam-03');
  });

  it('link ảnh thường hoặc mã lạ thì không phải hình có sẵn', () => {
    for (const url of ['https://x.vn/tam-03.jpg', 'preset:tam-99', 'preset:', 'tam-03'])
      expect(presetOfAvatarUrl(url)).toBeNull();
  });
});
