import { describe, expect, it } from 'vitest';
import { initialsOf } from './initials';

describe('initialsOf', () => {
  it('lấy chữ đầu của từ đầu và từ cuối', () => {
    expect(initialsOf('Nguyễn Lan')).toBe('NL');
    expect(initialsOf('  huỳnh nhật linh ')).toBe('HL');
  });
  it('một từ lấy 2 ký tự, chuỗi rỗng ra "?"', () => {
    expect(initialsOf('an')).toBe('AN');
    expect(initialsOf('   ')).toBe('?');
  });
});
