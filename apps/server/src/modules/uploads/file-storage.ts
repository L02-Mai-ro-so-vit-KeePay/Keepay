export type FileFolder = 'bills' | 'avatars';

/** Nơi lưu file tải lên; tách ra để test không ghi đĩa và sau này đổi sang S3 không đụng controller. */
export abstract class FileStorage {
  /** Lưu và trả về tên file (đường dẫn tương đối dưới /uploads). */
  abstract save(folder: FileFolder, data: Buffer, ext: string): Promise<string>;
  /** Xoá file theo URL đã trả cho client; file không còn thì bỏ qua. */
  abstract removeByUrl(folder: FileFolder, url: string): Promise<void>;
}
