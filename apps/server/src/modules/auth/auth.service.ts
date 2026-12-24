import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import type { LoginInput, RegisterInput } from '@keepay/shared';
import { LoginAttempts } from './login-attempts';
import { UsersRepository } from '../users/users.repository';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly jwt: JwtService,
    private readonly attempts: LoginAttempts,
  ) {}

  async register(input: RegisterInput) {
    if (await this.users.findByPhone(input.phone))
      throw new ConflictException('Số điện thoại đã được đăng ký');
    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await this.users.create({
      phone: input.phone,
      passwordHash,
      displayName: input.displayName,
    });
    return this.issue(user.id, user.displayName);
  }

  async login(input: LoginInput, ip: string) {
    this.attempts.start(input.phone, ip);
    const user = await this.users.findByPhone(input.phone);
    const ok = user && (await bcrypt.compare(input.password, user.passwordHash));
    if (!user || !ok) throw new UnauthorizedException('Số điện thoại hoặc mật khẩu không đúng');
    this.attempts.succeeded(input.phone, ip);
    return this.issue(user.id, user.displayName);
  }

  private async issue(userId: string, displayName: string) {
    const accessToken = await this.jwt.signAsync({ sub: userId });
    return { accessToken, user: { id: userId, displayName } };
  }
}
