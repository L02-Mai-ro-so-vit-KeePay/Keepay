import { Controller, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  forgotPasswordSchema,
  googleLoginSchema,
  googleRegisterSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  type ForgotPasswordInput,
  type GoogleLoginInput,
  type GoogleRegisterInput,
  type LoginInput,
  type RegisterInput,
  type ResetPasswordInput,
} from '@keepay/shared';
import { Throttle } from '@nestjs/throttler';
import { ClientIp } from '../../common/http/client-ip';
import { googleLoginResult, sessionResult } from '../../common/openapi/responses';
import { ApiNoContent, ApiResult, ZodBody } from '../../common/openapi/zod-openapi';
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

  @Throttle({ default: { ttl: 15 * 60_000, limit: 100 } })
  @Post('google')
  @HttpCode(200)
  @ApiResult(
    'Đăng nhập bằng Google (OIDC); người mới thì trả về needsPhone',
    200,
    googleLoginResult,
  )
  loginWithGoogle(
    @ZodBody(googleLoginSchema, { idToken: '<ID token của Google>' }) body: GoogleLoginInput,
  ) {
    return this.auth.loginWithGoogle(body.idToken);
  }

  @Throttle({ default: { ttl: 60 * 60_000, limit: 30 } })
  @Post('google/register')
  @ApiResult('Tạo tài khoản bằng Google kèm số điện thoại', 201, sessionResult)
  registerWithGoogle(
    @ZodBody(googleRegisterSchema, {
      idToken: '<ID token của Google>',
      phone: '0901234567',
      displayName: 'Minh Anh',
    })
    body: GoogleRegisterInput,
  ) {
    return this.auth.registerWithGoogle(body);
  }

  @Throttle({ default: { ttl: 60 * 60_000, limit: 20 } })
  @Post('forgot-password')
  @HttpCode(204)
  @ApiNoContent('Gửi mã đặt lại mật khẩu tới email khôi phục, nếu tài khoản có email')
  forgotPassword(
    @ZodBody(forgotPasswordSchema, { phone: '0901234567' }) body: ForgotPasswordInput,
  ) {
    return this.auth.forgotPassword(body.phone);
  }

  @Throttle({ default: { ttl: 15 * 60_000, limit: 30 } })
  @Post('reset-password')
  @HttpCode(200)
  @ApiResult('Đặt lại mật khẩu bằng mã trong email rồi đăng nhập luôn', 200, sessionResult)
  resetPassword(
    @ZodBody(resetPasswordSchema, {
      phone: '0901234567',
      code: '123456',
      newPassword: 'matkhaumoi456',
    })
    body: ResetPasswordInput,
    @ClientIp() ip: string,
  ) {
    return this.auth.resetPassword(body, ip);
  }
}
