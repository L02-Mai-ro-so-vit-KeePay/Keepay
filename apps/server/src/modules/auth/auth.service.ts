import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from '@keepay/shared';
import type { TokenPayload } from '../../common/guards/jwt-auth.guard';
import { EmailCodesService } from './email-codes.service';
import { LoginAttempts } from './login-attempts';
import { UsersRepository } from '../users/users.repository';
import { toPublicUser, type UserRecord } from '../users/users.types';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly users: UsersRepository,
    private readonly jwt: JwtService,
    private readonly attempts: LoginAttempts,
    private readonly codes: EmailCodesService,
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
    return this.issue(user);
  }

  async login(input: LoginInput, ip: string) {
    this.attempts.start(input.phone, ip);
    const user = await this.users.findByPhone(input.phone);
    const ok = user && (await bcrypt.compare(input.password, user.passwordHash));
    if (!user || !ok) throw new UnauthorizedException('Số điện thoại hoặc mật khẩu không đúng');
    this.attempts.succeeded(input.phone, ip);
    return this.issue(user);
  }

  /** Trả về user nếu mật khẩu đúng. Dùng 400 vì 401 nghĩa là phiên đăng nhập hỏng. */
  async requirePassword(userId: string, password: string): Promise<UserRecord> {
    const user = await this.users.findById(userId);
    if (!user || !(await bcrypt.compare(password, user.passwordHash)))
      throw new BadRequestException('Mật khẩu hiện tại không đúng');
    return user;
  }

  async changePassword(userId: string, input: ChangePasswordInput) {
    await this.requirePassword(userId, input.currentPassword);
    return this.issue(await this.setPassword(userId, input.newPassword));
  }

  /**
   * Gửi mã đặt lại mật khẩu. Luôn kết thúc như nhau và gửi ngầm, để người ngoài không dò được
   * số nào có tài khoản hay có email.
   */
  async forgotPassword(phone: string): Promise<void> {
    this.codes.assertReady();
    const user = await this.users.findByPhone(phone);
    if (!user?.email) return;
    void this.codes.send(user.id, 'RESET_PASSWORD', user.email).catch((e: unknown) => {
      this.logger.warn(`Không gửi mã đặt lại mật khẩu: ${e instanceof Error ? e.name : 'unknown'}`);
    });
  }

  async resetPassword({ phone, code, newPassword }: ResetPasswordInput, ip: string) {
    const user = await this.users.findByPhone(phone);
    if (!user) throw this.codes.invalid();
    await this.codes.use(user.id, 'RESET_PASSWORD', code);
    this.attempts.succeeded(phone, ip);
    return this.issue(await this.setPassword(user.id, newPassword));
  }

  private async setPassword(userId: string, password: string): Promise<UserRecord> {
    return this.users.setPassword(userId, await bcrypt.hash(password, 10));
  }

  private async issue(user: UserRecord) {
    const payload: TokenPayload = { sub: user.id, v: user.tokenVersion };
    return { accessToken: await this.jwt.signAsync(payload), user: toPublicUser(user) };
  }
}
