import { BadRequestException, ConflictException, Injectable, Logger } from '@nestjs/common';
import { presetOfAvatarUrl, type ChangeEmailInput, type UpdateProfileInput } from '@keepay/shared';
import { AuthService } from '../auth/auth.service';
import { EmailCodesService } from '../auth/email-codes.service';
import { GroupsService } from '../groups/groups.service';
import { FileStorage } from '../uploads/file-storage';
import { UsersRepository } from '../users/users.repository';
import { UsersService } from '../users/users.service';

/** Người vừa đăng ký đã gõ mật khẩu, nên trong lúc này thêm email đầu tiên không phải gõ lại. */
export const FIRST_EMAIL_MS = 60 * 60_000;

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
    if (password) await this.auth.requirePassword(userId, password);
    else await this.requireNewAccount(userId);
    const owner = await this.repo.findByEmail(email);
    if (owner && owner.id !== userId) throw this.emailTaken();
    await this.codes.send(userId, 'VERIFY_EMAIL', email);
  }

  /** Chỉ lưu email sau khi xác nhận, để gõ nhầm thì mã đặt lại mật khẩu không tới người lạ. */
  async confirmEmail(userId: string, code: string) {
    const email = await this.codes.use(userId, 'VERIFY_EMAIL', code);
    if (!(await this.repo.setEmail(userId, email))) throw this.emailTaken();
    return this.users.getProfile(userId);
  }

  private async requireNewAccount(userId: string): Promise<void> {
    const user = await this.repo.findById(userId);
    if (!user || user.email || Date.now() - user.createdAt.getTime() > FIRST_EMAIL_MS)
      throw new BadRequestException('Nhập mật khẩu hiện tại để thêm hoặc đổi email');
  }

  private emailTaken() {
    return new ConflictException('Email này đã dùng cho một tài khoản KeePay khác');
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
