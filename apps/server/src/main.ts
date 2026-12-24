import 'dotenv/config';
import 'reflect-metadata';
import { mkdir } from 'node:fs/promises';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { describeError } from './common/logging/describe-error';
import { loadEnv } from './config/env';

// Việc chạy ngầm như gửi thông báo mà lỗi thì chỉ ghi log, không để Node dừng cả server.
process.on('unhandledRejection', (e) => new Logger('Error').error(describeError(e)));

async function bootstrap() {
  const env = loadEnv(); // fail fast nếu thiếu/ sai biến môi trường
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableShutdownHooks();
  // Dừng ngay nếu không ghi được thư mục ảnh, thay vì chỉ lỗi khi có người tải ảnh lên.
  await mkdir(env.UPLOAD_DIR, { recursive: true });
  configureApp(app, env);
  await app.listen(env.PORT);
}
bootstrap().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
