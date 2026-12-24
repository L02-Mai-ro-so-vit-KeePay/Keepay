import type { Request } from 'express';
import { loadEnv } from '../../config/env';

/** Không cấu hình PUBLIC_BASE_URL thì dùng đúng host mà điện thoại vừa gọi tới (IP LAN khi dev). */
export function publicUrl(req: Request, path: string): string {
  const base = loadEnv().PUBLIC_BASE_URL ?? `${req.protocol}://${req.get('host')}`;
  return `${base.replace(/\/$/, '')}${path}`;
}
