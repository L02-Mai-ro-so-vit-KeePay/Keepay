import 'dotenv/config';
import 'reflect-metadata';
import { mkdir } from 'node:fs/promises';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { loadEnv } from './config/env';

async function bootstrap() {
  const env = loadEnv(); // fail fast nếu thiếu/ sai biến môi trường
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Server chạy sau proxy HTTPS: đọc X-Forwarded-Proto để link ảnh trả về là https.
  app.set('trust proxy', 1);
  app.enableShutdownHooks();
  app.setGlobalPrefix('api/v1');
  // Dừng ngay nếu không ghi được thư mục ảnh, thay vì chỉ lỗi khi có người tải ảnh lên.
  await mkdir(env.UPLOAD_DIR, { recursive: true });
  // Ảnh hoá đơn: tên file ngẫu nhiên nên link không đoán được; không liệt kê thư mục.
  app.useStaticAssets(env.UPLOAD_DIR, { prefix: '/uploads/', index: false, dotfiles: 'deny' });
  app.enableCors();
  await app.listen(env.PORT);
}
void bootstrap();
