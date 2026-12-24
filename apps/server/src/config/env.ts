import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET phải dài tối thiểu 16 ký tự'),
  PORT: z.coerce.number().int().positive().default(3000),
  /** Thư mục lưu ảnh hoá đơn; được phục vụ tĩnh tại /uploads. */
  UPLOAD_DIR: z.string().min(1).default('uploads'),
  /** URL công khai của server để ghép link ảnh; bỏ trống thì lấy theo host của request. */
  PUBLIC_BASE_URL: z.string().url().optional(),
  /** Chỉ cần khi bật "enhanced push security" trên Expo; bỏ trống vẫn gửi được. */
  EXPO_ACCESS_TOKEN: z.string().min(1).optional(),
});

export type Env = z.infer<typeof envSchema>;
let cached: Env | undefined;

/** Validate biến môi trường một lần; lỗi cấu hình sẽ làm app dừng ngay khi khởi động. */
export function loadEnv(): Env {
  if (!cached) cached = envSchema.parse(process.env);
  return cached;
}
