import { describe, expect, it } from 'vitest';
import { shouldDismiss } from './sheetGesture';

describe('shouldDismiss', () => {
  it('kéo quá gần một phần ba hoặc vuốt nhanh thì đóng', () => {
    expect(shouldDismiss(200, 0, 600)).toBe(true);
    expect(shouldDismiss(30, 1.2, 600)).toBe(true);
  });
  it('kéo nhẹ rồi thả thì bật lại', () => {
    expect(shouldDismiss(60, 0.1, 600)).toBe(false);
  });
  it('vuốt ngược lên thì không đóng', () => {
    expect(shouldDismiss(-50, 2, 600)).toBe(false);
  });
});
