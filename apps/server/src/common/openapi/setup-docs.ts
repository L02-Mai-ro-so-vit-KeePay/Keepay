import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule, type OpenAPIObject } from '@nestjs/swagger';

export function buildApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('KeePay API')
    .setDescription(
      'Chia tiền nhóm và tạo mã VietQR. Đăng nhập ở `POST /auth/login`, bấm **Authorize** rồi dán `accessToken`. ' +
        'Tiền là số nguyên VND. Gọi quá nhanh sẽ nhận lỗi 429. Đây là server thật: mỗi lần **Execute** đều ghi dữ liệu thật.',
    )
    .setVersion('1')
    .addBearerAuth()
    .build();
  return SwaggerModule.createDocument(app, config);
}

/** Trang tài liệu ở /docs, bản JSON ở /docs/json. */
export function setupDocs(app: INestApplication): void {
  SwaggerModule.setup('docs', app, () => buildApiDocument(app), {
    jsonDocumentUrl: 'docs/json',
    customSiteTitle: 'KeePay API',
  });
}
