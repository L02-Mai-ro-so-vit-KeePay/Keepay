import { z } from 'zod';

/** Giá trị mẫu công khai trong .env.example; dùng nó thì ai cũng tự tạo được token hợp lệ. */
const SAMPLE_JWT_SECRET = 'change-me-to-a-long-random-string';

const envSchema = z
  .object({
    NODE_ENV: z.string().default('development'),
    DATABASE_URL: z.string().min(1),
    JWT_SECRET: z.string().min(16, 'JWT_SECRET phải dài tối thiểu 16 ký tự'),
    PORT: z.coerce.number().int().positive().default(3000),
    /** Thư mục lưu ảnh hoá đơn; được phục vụ tĩnh tại /uploads. */
    UPLOAD_DIR: z.string().min(1).default('uploads'),
    /** URL công khai của server để ghép link ảnh; bỏ trống thì lấy theo host của request. */
    PUBLIC_BASE_URL: z.string().url().optional(),
    /** Chỉ cần khi bật "enhanced push security" trên Expo; bỏ trống vẫn gửi được. */
    EXPO_ACCESS_TOKEN: z.string().min(1).optional(),
    /** Khoá Mailjet và địa chỉ gửi đã xác nhận; thiếu một biến thì production tắt quên mật khẩu và email khôi phục. */
    MAILJET_API_KEY: z.string().min(1).optional(),
    MAILJET_SECRET_KEY: z.string().min(1).optional(),
    MAIL_FROM: z.string().email().optional(),
    /** OAuth client ID loại Web của Google; bỏ trống thì tắt đăng nhập bằng Google. Không phải bí mật. */
    GOOGLE_CLIENT_ID: z.string().min(1).optional(),
    /** Header chứa IP thật do proxy đặt (Railway: x-real-ip). Chỉ đặt khi server chắc chắn chạy sau proxy đó. */
    CLIENT_IP_HEADER: z.string().min(1).optional(),
    /** Các origin web được gọi API, cách nhau bằng dấu phẩy. */
    CORS_ORIGINS: z
      .string()
      .transform((s) =>
        s
          .split(',')
          .map((o) => o.trim())
          .filter(Boolean),
      )
      .optional(),
  })
  .refine((e) => e.NODE_ENV !== 'production' || e.JWT_SECRET !== SAMPLE_JWT_SECRET, {
    path: ['JWT_SECRET'],
    message: 'Không dùng JWT_SECRET mẫu trên production',
  });

export type Env = z.infer<typeof envSchema>;
let cached: Env | undefined;

export const parseEnv = (vars: NodeJS.ProcessEnv): Env => envSchema.parse(vars);

/** Validate biến môi trường một lần; lỗi cấu hình sẽ làm app dừng ngay khi khởi động. */
export function loadEnv(): Env {
  if (!cached) cached = parseEnv(process.env);
  return cached;
}
