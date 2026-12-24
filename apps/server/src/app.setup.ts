import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import type { Env } from './config/env';

/** Cấu hình HTTP của server, tách khỏi main.ts để test chạy đúng cấu hình thật. */
export function configureApp(app: NestExpressApplication, env: Env): void {
  // Server chạy sau proxy HTTPS: đọc X-Forwarded-Proto để link ảnh trả về là https.
  app.set('trust proxy', 1);
  app.use(helmet());
  // App điện thoại không cần CORS; chỉ trang web mới cần, nên production mặc định không mở cho nơi nào.
  const origins = env.CORS_ORIGINS ?? (env.NODE_ENV === 'production' ? [] : true);
  app.enableCors({ origin: origins });
  app.setGlobalPrefix('api/v1');
  // Ảnh hoá đơn: tên file ngẫu nhiên nên link không đoán được; không liệt kê thư mục.
  app.useStaticAssets(env.UPLOAD_DIR, { prefix: '/uploads/', index: false, dotfiles: 'deny' });
}
