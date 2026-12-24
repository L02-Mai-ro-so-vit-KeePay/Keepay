import { expect, it } from 'vitest';
import { photoOf, rememberPhotos } from './photos';

it('nhớ ảnh theo người, đổi ảnh thì lấy ảnh mới, gỡ ảnh thì về trống', () => {
  expect(photoOf('an')).toBeNull();
  rememberPhotos([
    { id: 'an', avatarUrl: 'https://a/1.jpg' },
    { id: 'binh', avatarUrl: null },
  ]);
  expect(photoOf('an')).toBe('https://a/1.jpg');
  expect(photoOf('binh')).toBeNull();
  rememberPhotos([{ id: 'an', avatarUrl: 'https://a/2.jpg' }]);
  expect(photoOf('an')).toBe('https://a/2.jpg');
  rememberPhotos([{ id: 'an', avatarUrl: null }]);
  expect(photoOf('an')).toBeNull();
});
