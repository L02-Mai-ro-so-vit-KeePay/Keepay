import {
  BadRequestException,
  Controller,
  Post,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { memoryStorage } from 'multer';
import { uploadResult } from '../../common/openapi/responses';
import { ApiResult, RequireAuth } from '../../common/openapi/zod-openapi';
import { loadEnv } from '../../config/env';
import { FileStorage } from './file-storage';
import { detectImageType } from './image-type';

/** App đã nén ảnh trước khi gửi; giới hạn này chỉ chặn file bất thường. */
export const MAX_BILL_BYTES = 5 * 1024 * 1024;

@ApiTags('Khoản chi')
@Controller('uploads')
@RequireAuth()
export class UploadsController {
  constructor(private readonly storage: FileStorage) {}

  @Post('bills')
  @ApiResult('Tải ảnh hoá đơn lên (JPEG, PNG, WebP, tối đa 5 MB)', 201, uploadResult)
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_BILL_BYTES, files: 1 },
    }),
  )
  async uploadBill(@UploadedFile() file: Express.Multer.File | undefined, @Req() req: Request) {
    if (!file) throw new BadRequestException('Thiếu ảnh hoá đơn (field "file")');
    const ext = detectImageType(file.buffer);
    if (!ext) throw new BadRequestException('Chỉ nhận ảnh JPEG, PNG hoặc WebP');
    const path = await this.storage.save(file.buffer, ext);
    // Không cấu hình PUBLIC_BASE_URL thì dùng đúng host mà điện thoại vừa gọi tới (IP LAN khi dev).
    const base = loadEnv().PUBLIC_BASE_URL ?? `${req.protocol}://${req.get('host')}`;
    return { url: `${base.replace(/\/$/, '')}/uploads/${path}` };
  }
}
