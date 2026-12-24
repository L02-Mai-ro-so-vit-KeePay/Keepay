import { describe, expect, it } from 'vitest';
import { composeReminder, reminderTexts } from './reminder';

describe('lời nhắc', () => {
  it('lời nào cũng nêu số tiền và khoản cần trả', () => {
    for (const t of reminderTexts(540_000, 'Đà Lạt')) {
      expect(t).toContain('540.000');
      expect(t).toContain('Đà Lạt');
    }
  });
  it('chỉ kèm tài khoản khi có', () => {
    expect(composeReminder('Nhắc nè', null)).toBe('Nhắc nè');
    expect(
      composeReminder('Nhắc nè', {
        bankBin: '970436',
        accountNumber: '0123',
        accountHolder: 'AN DEMO',
      }),
    ).toBe('Nhắc nè\n\nVietcombank: 0123\nAN DEMO');
  });
});
