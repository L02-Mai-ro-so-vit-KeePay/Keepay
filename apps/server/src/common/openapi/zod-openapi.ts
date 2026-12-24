import { applyDecorators, Body, Query, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiNoContentResponse,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { SchemaObject } from '@nestjs/swagger/dist/interfaces/open-api-spec.interface';
import { ZodOptional, type AnyZodObject, type z, type ZodTypeAny } from 'zod';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { ZodValidationPipe } from '../pipes/zod-validation.pipe';

// Kiểu gốc của thư viện quá sâu làm TypeScript báo TS2589.
const convert = zodToJsonSchema as unknown as (schema: ZodTypeAny, options: object) => SchemaObject;

export function toOpenApi(schema: ZodTypeAny): SchemaObject {
  return convert(schema, {
    target: 'openApi3',
    $refStrategy: 'none',
    // Bỏ additionalProperties để Swagger không tự thêm field giả vào ví dụ.
    allowedAdditionalProperties: undefined,
    rejectedAdditionalProperties: undefined,
  });
}

/** Bắt đăng nhập; gộp guard với phần tài liệu để hai bên không lệch nhau. */
export const RequireAuth = () =>
  applyDecorators(
    UseGuards(JwtAuthGuard),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: 'Thiếu access token, token sai hoặc đã hết hạn' }),
  );

/** Validate body bằng schema và đưa chính schema đó vào tài liệu. */
export function ZodBody<S extends ZodTypeAny>(schema: S, example: z.input<S>): ParameterDecorator {
  return (target, key, index) => {
    Body(new ZodValidationPipe(schema))(target, key, index);
    const method = Object.getOwnPropertyDescriptor(target, key!)!;
    ApiBody({ schema: { ...toOpenApi(schema), example } })(target, key!, method);
    ApiBadRequestResponse({ description: 'Dữ liệu gửi lên không hợp lệ' })(target, key!, method);
  };
}

export function ZodQuery(schema: AnyZodObject): ParameterDecorator {
  return (target, key, index) => {
    Query(new ZodValidationPipe(schema))(target, key, index);
    const method = Object.getOwnPropertyDescriptor(target, key!)!;
    for (const [name, field] of Object.entries(schema.shape as Record<string, ZodTypeAny>))
      ApiQuery({
        name,
        required: !field.isOptional(),
        schema: toOpenApi(field instanceof ZodOptional ? field.unwrap() : field),
      })(target, key!, method);
  };
}

type Returns<T> = (...args: never[]) => T | Promise<T>;

/** Mô tả route và kết quả trả về; kiểu của schema phải khớp với kiểu hàm trả ra, sai thì không compile. */
export function ApiResult<S extends ZodTypeAny>(summary: string, status: 200 | 201, schema: S) {
  return <M extends Returns<z.output<S>>>(
    target: object,
    key: string | symbol,
    method: TypedPropertyDescriptor<M>,
  ): void => {
    ApiOperation({ summary })(target, key, method);
    ApiResponse({ status, description: 'Thành công', schema: toOpenApi(schema) })(
      target,
      key,
      method,
    );
  };
}

export const ApiNoContent = (summary: string) =>
  applyDecorators(
    ApiOperation({ summary }),
    ApiNoContentResponse({ description: 'Thành công, không có nội dung' }),
  );
