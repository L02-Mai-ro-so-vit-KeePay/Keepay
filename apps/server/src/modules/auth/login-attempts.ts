import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

export const LOGIN_WINDOW_MS = 15 * 60_000;
/** Cùng một số điện thoại từ cùng một IP. */
export const MAX_PER_PHONE_AND_IP = 5;
/** Cùng một số điện thoại từ mọi IP: chặn việc đổi IP để dò, đủ cao để khó bị lợi dụng khoá người khác. */
export const MAX_PER_PHONE = 30;
const PRUNE_AT = 10_000;

/** Đếm lần đăng nhập sai trong bộ nhớ; chỉ đúng khi server chạy một bản (đang bắt buộc vì dùng volume). */
@Injectable()
export class LoginAttempts {
  private readonly entries = new Map<string, { count: number; resetAt: number }>();

  /** Ghi nhận trước khi so mật khẩu, để nhiều request gửi cùng lúc không vượt được giới hạn. */
  start(phone: string, ip: string): void {
    const now = Date.now();
    if (this.entries.size > PRUNE_AT)
      for (const [key, e] of this.entries) if (e.resetAt <= now) this.entries.delete(key);

    const limits = [
      { key: `${phone}|${ip}`, max: MAX_PER_PHONE_AND_IP },
      { key: phone, max: MAX_PER_PHONE },
    ];
    for (const { key, max } of limits) {
      const e = this.entries.get(key);
      if (e && e.resetAt > now && e.count >= max) {
        const minutes = Math.ceil((e.resetAt - now) / 60_000);
        throw new HttpException(
          `Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ${minutes} phút.`,
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }
    for (const { key } of limits) {
      const e = this.entries.get(key);
      if (e && e.resetAt > now) e.count++;
      else this.entries.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    }
  }

  succeeded(phone: string, ip: string): void {
    this.entries.delete(`${phone}|${ip}`);
    this.entries.delete(phone);
  }
}
