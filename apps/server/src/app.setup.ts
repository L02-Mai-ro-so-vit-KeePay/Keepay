import type { NestExpressApplication } from '@nestjs/platform-express';
import { HttpAdapterHost } from '@nestjs/core';
import helmet from 'helmet';
import { ErrorFilter } from './common/logging/error.filter';
import { requestLogger } from './common/logging/request-logger';
import { setupDocs } from './common/openapi/setup-docs';
import type { Env } from './config/env';

/** Cấu hình HTTP của server, tách khỏi main.ts để test chạy đúng cấu hình thật. */
export function configureApp(app: NestExpressApplication, env: Env): void {
  // Server chạy sau proxy HTTPS: đọc X-Forwarded-Proto để link ảnh trả về là https.
  app.set('trust proxy', 1);
  app.use(requestLogger);
  app.useGlobalFilters(new ErrorFilter(app.get(HttpAdapterHost).httpAdapter));
  app.use(helmet());
  // App điện thoại không cần CORS; chỉ trang web mới cần, nên production mặc định không mở cho nơi nào.
  const origins = env.CORS_ORIGINS ?? (env.NODE_ENV === 'production' ? [] : true);
  app.enableCors({ origin: origins });
  app.setGlobalPrefix('api/v1', { exclude: ['no/:token', 'bank-return'] });
  // Ảnh hoá đơn: tên file ngẫu nhiên nên link không đoán được; không liệt kê thư mục.
  app.useStaticAssets(env.UPLOAD_DIR, { prefix: '/uploads/', index: false, dotfiles: 'deny' });
  setupDocs(app);
}
