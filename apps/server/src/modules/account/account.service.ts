import { Injectable, Logger } from '@nestjs/common';
import { presetOfAvatarUrl, type ChangeEmailInput, type UpdateProfileInput } from '@keepay/shared';
import { AuthService } from '../auth/auth.service';
import { EmailCodesService } from '../auth/email-codes.service';
import { GroupsService } from '../groups/groups.service';
import { FileStorage } from '../uploads/file-storage';
import { UsersRepository } from '../users/users.repository';
import { UsersService } from '../users/users.service';

@Injectable()
export class AccountService {
  private readonly logger = new Logger(AccountService.name);

  constructor(
    private readonly repo: UsersRepository,
    private readonly users: UsersService,
    private readonly auth: AuthService,
    private readonly codes: EmailCodesService,
    private readonly groups: GroupsService,
    private readonly storage: FileStorage,
  ) {}

  async updateProfile(userId: string, { displayName }: UpdateProfileInput) {
    await this.repo.update(userId, { displayName });
    return this.users.getProfile(userId);
  }

  /** `avatarUrl` null = về lại linh vật mặc định. */
  async setAvatar(userId: string, avatarUrl: string | null) {
    const old = (await this.users.getProfile(userId)).avatarUrl;
    await this.repo.update(userId, { avatarUrl });
    if (old) await this.removeAvatarFile(old);
    return this.users.getProfile(userId);
  }

  /** Hỏi mật khẩu vì ai đổi được email khôi phục là chiếm được tài khoản. */
  async startEmailChange(userId: string, { email, password }: ChangeEmailInput) {
    this.codes.assertReady();
    await this.auth.requirePassword(userId, password);
    await this.codes.send(userId, 'VERIFY_EMAIL', email);
  }

  /** Chỉ lưu email sau khi xác nhận, để gõ nhầm thì mã đặt lại mật khẩu không tới người lạ. */
  async confirmEmail(userId: string, code: string) {
    const email = await this.codes.use(userId, 'VERIFY_EMAIL', code);
    await this.repo.update(userId, { email });
    return this.users.getProfile(userId);
  }

  /**
   * Xoá thông tin cá nhân nhưng giữ dòng user ẩn danh, vì khoản chi và lần trả của người khác
   * vẫn cần tham chiếu tới.
   */
  async deleteAccount(userId: string, password: string): Promise<void> {
    const user = await this.auth.requirePassword(userId, password);
    await this.groups.leaveAll(userId);
    await this.repo.anonymize(userId);
    if (user.avatarUrl) await this.removeAvatarFile(user.avatarUrl);
  }

  /** Còn sót file cũ thì chỉ tốn chỗ, không đáng làm hỏng thao tác của người dùng. */
  private async removeAvatarFile(url: string): Promise<void> {
    if (presetOfAvatarUrl(url)) return;
    await this.storage.removeByUrl('avatars', url).catch((e: unknown) => {
      this.logger.warn(`Không xoá được ảnh cũ: ${e instanceof Error ? e.name : 'unknown'}`);
    });
  }
}
