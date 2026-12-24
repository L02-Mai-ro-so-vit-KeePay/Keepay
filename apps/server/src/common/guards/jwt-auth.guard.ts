import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersRepository } from '../../modules/users/users.repository';

export interface TokenPayload {
  sub: string;
  /** Phiên bản phiên đăng nhập; token cấp trước khi có trường này coi như 0. */
  v?: number;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly users: UsersRepository,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const header: string | undefined = req.headers['authorization'];
    const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    if (!token) throw new UnauthorizedException('Thiếu access token');
    const payload = await this.jwt.verifyAsync<TokenPayload>(token).catch(() => null);
    // Lỗi đọc DB phải thành 500, không được biến thành 401 làm app đăng xuất người dùng.
    const user = payload && (await this.users.findById(payload.sub));
    if (!user || user.deletedAt || user.tokenVersion !== (payload.v ?? 0))
      throw new UnauthorizedException('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    req.user = { id: user.id };
    return true;
  }
}
