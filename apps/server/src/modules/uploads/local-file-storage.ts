import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { loadEnv } from '../../config/env';
import { FileStorage } from './file-storage';

@Injectable()
export class LocalFileStorage extends FileStorage {
  async save(data: Buffer, ext: string): Promise<string> {
    const dir = join(loadEnv().UPLOAD_DIR, 'bills');
    await mkdir(dir, { recursive: true });
    // Tên ngẫu nhiên: không đoán được link hoá đơn của người khác, không trùng tên.
    const name = `${randomUUID()}.${ext}`;
    await writeFile(join(dir, name), data);
    return `bills/${name}`;
  }
}
