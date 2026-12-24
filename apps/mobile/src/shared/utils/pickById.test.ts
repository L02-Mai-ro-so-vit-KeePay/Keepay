import { describe, expect, it } from 'vitest';
import { mascots } from '../mascot/mascots';
import { pickById } from './pickById';

describe('pickById', () => {
  it('cùng id luôn ra cùng một linh vật', () => {
    expect(pickById('user-1', mascots)).toBe(pickById('user-1', mascots));
  });
  it('mọi linh vật đều có người dùng được', () => {
    const used = new Set(Array.from({ length: 500 }, (_, i) => pickById(`user-${i}`, mascots)));
    expect(used.size).toBe(mascots.length);
  });
});
