import 'dotenv/config';
import 'reflect-metadata';
import { mkdir } from 'node:fs/promises';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { loadEnv } from './config/env';

async function bootstrap() {
  const env = loadEnv(); // fail fast nếu thiếu/ sai biến môi trường
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableShutdownHooks();
  // Dừng ngay nếu không ghi được thư mục ảnh, thay vì chỉ lỗi khi có người tải ảnh lên.
  await mkdir(env.UPLOAD_DIR, { recursive: true });
  configureApp(app, env);
  await app.listen(env.PORT);
}
void bootstrap();
