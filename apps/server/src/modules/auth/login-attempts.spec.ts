import {
  LOGIN_WINDOW_MS,
  LoginAttempts,
  MAX_PER_PHONE,
  MAX_PER_PHONE_AND_IP,
} from './login-attempts';

const PHONE = '0900000001';

describe('LoginAttempts', () => {
  let attempts: LoginAttempts;
  const repeat = (n: number, ip: (i: number) => string) => {
    for (let i = 0; i < n; i++) attempts.start(PHONE, ip(i));
  };
  beforeEach(() => {
    jest.useFakeTimers();
    attempts = new LoginAttempts();
  });
  afterEach(() => jest.useRealTimers());

  it('khoá số điện thoại trên một IP nhưng IP khác vẫn đăng nhập được', () => {
    repeat(MAX_PER_PHONE_AND_IP, () => 'a');
    expect(() => attempts.start(PHONE, 'a')).toThrow('Vui lòng thử lại sau 15 phút');
    expect(() => attempts.start(PHONE, 'b')).not.toThrow();
    expect(() => attempts.start('0900000002', 'a')).not.toThrow();
  });
  it('đổi IP liên tục vẫn bị chặn theo số điện thoại', () => {
    repeat(MAX_PER_PHONE, (i) => `ip-${i}`);
    expect(() => attempts.start(PHONE, 'ip-moi')).toThrow('quá nhiều lần');
  });
  it('đăng nhập đúng thì đếm lại từ đầu', () => {
    repeat(MAX_PER_PHONE_AND_IP - 1, () => 'a');
    attempts.succeeded(PHONE, 'a');
    expect(() => repeat(MAX_PER_PHONE_AND_IP, () => 'a')).not.toThrow();
  });
  it('hết thời gian khoá thì thử lại được', () => {
    repeat(MAX_PER_PHONE_AND_IP, () => 'a');
    jest.advanceTimersByTime(LOGIN_WINDOW_MS);
    expect(() => attempts.start(PHONE, 'a')).not.toThrow();
  });
});
