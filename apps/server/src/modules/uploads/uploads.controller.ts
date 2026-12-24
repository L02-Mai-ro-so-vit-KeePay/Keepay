import { Controller, Post, Req, UploadedFile } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { uploadResult } from '../../common/openapi/responses';
import { ApiResult, RequireAuth } from '../../common/openapi/zod-openapi';
import { FileStorage } from './file-storage';
import { ImageUpload, publicFileUrl, requireImage } from './image-upload';

@ApiTags('Khoản chi')
@Controller('uploads')
@RequireAuth()
export class UploadsController {
  constructor(private readonly storage: FileStorage) {}

  @Post('bills')
  @ApiResult('Tải ảnh hoá đơn lên (JPEG, PNG, WebP, tối đa 5 MB)', 201, uploadResult)
  @ImageUpload()
  async uploadBill(@UploadedFile() file: Express.Multer.File | undefined, @Req() req: Request) {
    const { data, ext } = requireImage(file);
    return { url: publicFileUrl(req, await this.storage.save('bills', data, ext)) };
  }
}
