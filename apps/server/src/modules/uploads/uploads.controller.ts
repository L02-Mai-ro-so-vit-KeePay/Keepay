import {
  BadRequestException,
  Controller,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { loadEnv } from '../../config/env';
import { FileStorage } from './file-storage';
import { detectImageType } from './image-type';

/** App đã nén ảnh trước khi gửi; giới hạn này chỉ chặn file bất thường. */
export const MAX_BILL_BYTES = 5 * 1024 * 1024;

@Controller('uploads')
@UseGuards(JwtAuthGuard)
export class UploadsController {
  constructor(private readonly storage: FileStorage) {}

  @Post('bills')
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
