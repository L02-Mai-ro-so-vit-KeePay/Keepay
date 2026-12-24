import { describeError } from './describe-error';
import { loggedPath } from './request-logger';

describe('describeError', () => {
  it('bỏ message của Prisma nhưng giữ mã lỗi và vị trí lỗi', () => {
    const e = Object.assign(new Error('Invalid create(): phone "0901234567"'), {
      name: 'PrismaClientKnownRequestError',
      code: 'P2002',
    });
    const text = describeError(e);
    expect(text).toMatch(/^PrismaClientKnownRequestError P2002\n\s+at /);
    expect(text).not.toContain('0901234567');
  });

  it('che dãy số dài trong message của lỗi khác', () => {
    expect(describeError(new Error('STK 0123456789 sai'))).toMatch(/^Error: STK \*\*\* sai\n/);
  });
});

describe('loggedPath', () => {
  it('bỏ query string và che tên file ảnh', () => {
    expect(loggedPath('/api/v1/groups/g1/activity?cursor=abc')).toBe('/api/v1/groups/g1/activity');
    expect(loggedPath('/uploads/bills/a.jpg')).toBe('/uploads/***');
  });
});
