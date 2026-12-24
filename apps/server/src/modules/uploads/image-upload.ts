import { applyDecorators, BadRequestException, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes } from '@nestjs/swagger';
import type { Request } from 'express';
import { memoryStorage } from 'multer';
import { publicUrl } from '../../common/http/public-url';
import { detectImageType, type ImageExt } from './image-type';

/** App đã nén ảnh trước khi gửi; giới hạn này chỉ chặn file bất thường. */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Nhận một ảnh ở field "file" của form multipart. */
export const ImageUpload = () =>
  applyDecorators(
    ApiConsumes('multipart/form-data'),
    ApiBody({
      schema: {
        type: 'object',
        required: ['file'],
        properties: { file: { type: 'string', format: 'binary' } },
      },
    }),
    UseInterceptors(
      FileInterceptor('file', {
        storage: memoryStorage(),
        limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
      }),
    ),
  );

export function requireImage(file: Express.Multer.File | undefined): {
  data: Buffer;
  ext: ImageExt;
} {
  if (!file) throw new BadRequestException('Thiếu ảnh (field "file")');
  const ext = detectImageType(file.buffer);
  if (!ext) throw new BadRequestException('Chỉ nhận ảnh JPEG, PNG hoặc WebP');
  return { data: file.buffer, ext };
}

export function publicFileUrl(req: Request, path: string): string {
  return publicUrl(req, `/uploads/${path}`);
}
