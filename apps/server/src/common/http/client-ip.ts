import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { loadEnv } from '../../config/env';

/** IP người gọi. Trên cloud phải đọc từ header của proxy, nếu không mọi người dùng chung một IP. */
export function clientIp(req: Request): string {
  const header = loadEnv().CLIENT_IP_HEADER;
  return (header && req.get(header)) || req.ip || 'unknown';
}

export const ClientIp = createParamDecorator((_: unknown, ctx: ExecutionContext) =>
  clientIp(ctx.switchToHttp().getRequest<Request>()),
);
