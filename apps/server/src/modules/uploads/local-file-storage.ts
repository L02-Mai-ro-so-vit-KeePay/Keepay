import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { loadEnv } from '../../config/env';
import { FileStorage, type FileFolder } from './file-storage';

@Injectable()
export class LocalFileStorage extends FileStorage {
  async save(folder: FileFolder, data: Buffer, ext: string): Promise<string> {
    const dir = join(loadEnv().UPLOAD_DIR, folder);
    await mkdir(dir, { recursive: true });
    // Tên ngẫu nhiên: không đoán được link ảnh của người khác, không trùng tên.
    const name = `${randomUUID()}.${ext}`;
    await writeFile(join(dir, name), data);
    return `${folder}/${name}`;
  }
  async removeByUrl(folder: FileFolder, url: string): Promise<void> {
    // basename giữ cho đường dẫn không thoát ra ngoài thư mục.
    const name = basename(new URL(url).pathname);
    if (name) await rm(join(loadEnv().UPLOAD_DIR, folder, name), { force: true });
  }
}
