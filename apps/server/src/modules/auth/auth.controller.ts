import { Controller, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { loginSchema, registerSchema, type LoginInput, type RegisterInput } from '@keepay/shared';
import { Throttle } from '@nestjs/throttler';
import { ClientIp } from '../../common/http/client-ip';
import { sessionResult } from '../../common/openapi/responses';
import { ApiResult, ZodBody } from '../../common/openapi/zod-openapi';
import { AuthService } from './auth.service';

@ApiTags('Tài khoản')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // Mỗi lần đăng ký hoặc đăng nhập đều băm mật khẩu nên tốn CPU, giới hạn chặt hơn route khác.
  @Throttle({ default: { ttl: 60 * 60_000, limit: 30 } })
  @Post('register')
  @ApiResult('Đăng ký tài khoản', 201, sessionResult)
  register(
    @ZodBody(registerSchema, {
      phone: '0901234567',
      password: 'matkhau123',
      displayName: 'Minh Anh',
    })
    body: RegisterInput,
  ) {
    return this.auth.register(body);
  }

  @Throttle({ default: { ttl: 15 * 60_000, limit: 100 } })
  @Post('login')
  @HttpCode(200)
  @ApiResult('Đăng nhập', 200, sessionResult)
  login(
    @ZodBody(loginSchema, { phone: '0901234567', password: 'matkhau123' }) body: LoginInput,
    @ClientIp() ip: string,
  ) {
    return this.auth.login(body, ip);
  }
}
