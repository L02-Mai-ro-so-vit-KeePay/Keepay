import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { loginSchema, registerSchema, type LoginInput, type RegisterInput } from '@keepay/shared';
import { Throttle } from '@nestjs/throttler';
import { ClientIp } from '../../common/http/client-ip';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // Mỗi lần đăng ký hoặc đăng nhập đều băm mật khẩu nên tốn CPU, giới hạn chặt hơn route khác.
  @Throttle({ default: { ttl: 60 * 60_000, limit: 30 } })
  @Post('register')
  register(@Body(new ZodValidationPipe(registerSchema)) body: RegisterInput) {
    return this.auth.register(body);
  }

  @Throttle({ default: { ttl: 15 * 60_000, limit: 100 } })
  @Post('login')
  @HttpCode(200)
  login(@Body(new ZodValidationPipe(loginSchema)) body: LoginInput, @ClientIp() ip: string) {
    return this.auth.login(body, ip);
  }
}
