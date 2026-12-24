import { BadRequestException } from '@nestjs/common';

/** Dòng cuối của trang trước, theo thứ tự mới nhất trước. */
export interface PageCursor {
  createdAt: Date;
  id: string;
}

/** Con trỏ mờ (base64url) để client không phụ thuộc vào cách sắp xếp bên trong. */
export function encodeCursor(c: PageCursor): string {
  return Buffer.from(JSON.stringify({ t: c.createdAt.toISOString(), id: c.id })).toString(
    'base64url',
  );
}

export function decodeCursor(raw: string | undefined): PageCursor | null {
  if (!raw) return null;
  try {
    const { t, id } = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')) as {
      t?: unknown;
      id?: unknown;
    };
    const createdAt = new Date(String(t));
    if (typeof id !== 'string' || !id || Number.isNaN(createdAt.getTime())) throw new Error();
    return { createdAt, id };
  } catch {
    throw new BadRequestException('Con trỏ phân trang không hợp lệ');
  }
}

/** Thứ tự chung khi gộp nhiều bảng: mới trước, cùng thời điểm thì id lớn trước (khớp ORDER BY). */
export function compareDesc(a: PageCursor, b: PageCursor): number {
  const dt = b.createdAt.getTime() - a.createdAt.getTime();
  if (dt !== 0) return dt;
  return a.id < b.id ? 1 : a.id > b.id ? -1 : 0;
}
