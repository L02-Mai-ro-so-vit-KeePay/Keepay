import type { TokenPayload } from 'google-auth-library';
import { toGoogleIdentity } from './oidc-google-verifier';

const payload = (more: Partial<TokenPayload>): TokenPayload => ({
  iss: 'https://accounts.google.com',
  aud: 'client',
  iat: 0,
  exp: 1,
  sub: 'g1',
  email: 'An@Gmail.com',
  email_verified: true,
  name: ' An ',
  ...more,
});

describe('toGoogleIdentity', () => {
  it('lấy mã Google, email chữ thường và tên', () => {
    expect(toGoogleIdentity(payload({}))).toEqual({
      googleId: 'g1',
      email: 'an@gmail.com',
      displayName: 'An',
      ownsMailbox: true,
    });
  });

  it('email ngoài Google chỉ được tin khi là Google Workspace', () => {
    expect(toGoogleIdentity(payload({ email: 'an@yahoo.com' })).ownsMailbox).toBe(false);
    expect(
      toGoogleIdentity(payload({ email: 'an@truong.edu.vn', hd: 'truong.edu.vn' })).ownsMailbox,
    ).toBe(true);
  });

  it('token hỏng hoặc email chưa xác nhận thì từ chối', () => {
    expect(() => toGoogleIdentity(undefined)).toThrow('không hợp lệ');
    expect(() => toGoogleIdentity(payload({ email_verified: false }))).toThrow('không hợp lệ');
  });
});
