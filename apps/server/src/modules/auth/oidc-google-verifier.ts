import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { OAuth2Client, type TokenPayload } from 'google-auth-library';
import { loadEnv } from '../../config/env';
import { GoogleVerifier, type GoogleIdentity } from './google-verifier';

@Injectable()
export class OidcGoogleVerifier extends GoogleVerifier {
  private readonly logger = new Logger(OidcGoogleVerifier.name);
  private readonly client = new OAuth2Client();

  async verify(idToken: string): Promise<GoogleIdentity> {
    const audience = loadEnv().GOOGLE_CLIENT_ID;
    if (!audience) throw new ServiceUnavailableException('KeePay chưa bật đăng nhập bằng Google.');
    // Tải khoá công khai trước (thư viện tự nhớ), để phân biệt "không hỏi được Google" với "token sai".
    await this.client.getFederatedSignonCertsAsync().catch(() => {
      this.logger.warn('Không tải được khoá công khai của Google');
      throw new ServiceUnavailableException('Chưa hỏi được Google. Vui lòng thử lại sau ít phút.');
    });
    // Không ghi lỗi gốc: thông báo của thư viện có thể chứa nội dung token.
    const ticket = await this.client.verifyIdToken({ idToken, audience }).catch(() => null);
    return toGoogleIdentity(ticket?.getPayload());
  }
}

export function toGoogleIdentity(payload: TokenPayload | undefined): GoogleIdentity {
  if (!payload?.sub || !payload.email || !payload.email_verified)
    throw new UnauthorizedException('Phiên đăng nhập Google không hợp lệ hoặc đã hết hạn');
  const email = payload.email.toLowerCase();
  return {
    googleId: payload.sub,
    email,
    displayName: (payload.name ?? '').trim().slice(0, 50),
    // Google chỉ bảo đảm quyền sở hữu với @gmail.com và Google Workspace (có claim `hd`).
    ownsMailbox: email.endsWith('@gmail.com') || !!payload.hd,
  };
}
