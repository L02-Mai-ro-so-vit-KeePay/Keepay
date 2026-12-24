import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import type { AuthUser } from '../decorators/current-user.decorator';

const logger = new Logger('HTTP');

/** Bỏ query string; che tên file ảnh hoá đơn và token link xem nợ vì ai có link đều mở được. */
export function loggedPath(url: string): string {
  const path = (url.split('?')[0] ?? '').slice(0, 200);
  // Express không phân biệt hoa thường khi khớp route.
  return path.replace(/^\/(uploads|no)\/.*/is, '/$1/***');
}

/** Ghi mỗi request một dòng. Không ghi body, header hay IP vì chứa mật khẩu, token và dữ liệu cá nhân. */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = process.hrtime.bigint();
  const requestId = randomUUID();
  res.locals.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  const path = loggedPath(req.originalUrl);

  res.on('close', () => {
    // Railway gọi health liên tục, ghi lại chỉ làm loãng log.
    if (path === '/api/v1/health' && res.statusCode < 400) return;
    const ms = Math.round(Number(process.hrtime.bigint() - start) / 1e6);
    const user = (req as Request & { user?: AuthUser }).user?.id ?? '-';
    const cut = res.writableFinished ? '' : ' (client ngắt kết nối)';
    const line = `${req.method} ${path} ${res.statusCode} ${ms}ms user=${user} id=${requestId}${cut}`;
    if (res.statusCode >= 400) logger.warn(line);
    else logger.log(line);
  });
  next();
}
