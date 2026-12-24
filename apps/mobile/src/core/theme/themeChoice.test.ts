import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME, parseTheme, schemeOf } from './themeChoice';

describe('parseTheme', () => {
  it('đọc lại đúng lựa chọn đã lưu', () => {
    const saved = { mode: 'dark', brand: 'purple' } as const;
    expect(parseTheme(JSON.stringify(saved))).toEqual(saved);
  });

  it('chưa lưu hoặc bản lưu hỏng thì dùng mặc định', () => {
    for (const raw of [null, '', 'hỏng', 'null', '[]'])
      expect(parseTheme(raw)).toEqual(DEFAULT_THEME);
  });

  it('chỉ bỏ phần không hiểu, giữ phần còn đúng', () => {
    expect(parseTheme('{"mode":"dark","brand":"hồng"}')).toEqual({ mode: 'dark', brand: 'green' });
  });
});

describe('schemeOf', () => {
  it('theo máy thì lấy chế độ của máy, không rõ thì sáng', () => {
    expect(schemeOf('system', 'dark')).toBe('dark');
    expect(schemeOf('system', null)).toBe('light');
  });
  it('chọn tay thì không phụ thuộc máy', () => {
    expect(schemeOf('light', 'dark')).toBe('light');
  });
});
