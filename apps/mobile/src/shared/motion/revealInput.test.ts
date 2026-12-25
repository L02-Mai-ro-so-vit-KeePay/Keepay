import { describe, expect, it } from 'vitest';
import { revealDelta } from './revealInput';

const view = { top: 100, bottom: 500 };

describe('revealDelta', () => {
  it('ô đã thấy trọn thì không cuộn', () => {
    expect(revealDelta({ top: 200, bottom: 250 }, view)).toBe(0);
  });

  it('ô bị bàn phím che thì cuộn lên, chừa chỗ cho nút bên dưới', () => {
    expect(revealDelta({ top: 480, bottom: 530 }, view)).toBe(126);
  });

  it('khung nhìn hẹp thì cuộn vừa đủ để vẫn còn nhãn của ô', () => {
    expect(revealDelta({ top: 160, bottom: 210 }, { top: 100, bottom: 180 })).toBe(20);
  });

  it('ô nằm khuất phía trên thì cuộn ngược lại', () => {
    expect(revealDelta({ top: 110, bottom: 160 }, view)).toBe(-30);
  });
});
