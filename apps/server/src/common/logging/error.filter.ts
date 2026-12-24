import { ArgumentsHost, Catch, HttpException, Logger } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import type { Response } from 'express';
import { describeError } from './describe-error';

/** Ghi log lỗi ngoài dự kiến thay cho filter mặc định, vì filter mặc định ghi nguyên message của lỗi. */
@Catch()
export class ErrorFilter extends BaseExceptionFilter {
  private readonly errors = new Logger('Error');

  override catch(exception: unknown, host: ArgumentsHost): void {
    if (exception instanceof HttpException) return super.catch(exception, host);
    const { statusCode, message } = (exception ?? {}) as { statusCode?: number; message?: string };
    // Lỗi do client mà Express ném ra, ví dụ body quá lớn.
    if (statusCode && statusCode >= 400 && statusCode < 500)
      return super.catch(new HttpException(message ?? 'Bad Request', statusCode), host);

    const requestId = host.switchToHttp().getResponse<Response>().locals.requestId as string;
    this.errors.error(`id=${requestId} ${describeError(exception)}`);
    super.catch(new HttpException('Internal server error', 500), host);
  }
}
