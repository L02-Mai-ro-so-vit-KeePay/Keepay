import 'dotenv/config';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { loadEnv } from './config/env';

async function bootstrap() {
  const env = loadEnv(); // fail fast nếu thiếu/ sai biến môi trường
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.setGlobalPrefix('api/v1');
  // Ảnh hoá đơn: tên file ngẫu nhiên nên link không đoán được; không liệt kê thư mục.
  app.useStaticAssets(env.UPLOAD_DIR, { prefix: '/uploads/', index: false, dotfiles: 'deny' });
  app.enableCors();
  await app.listen(env.PORT);
}
void bootstrap();
