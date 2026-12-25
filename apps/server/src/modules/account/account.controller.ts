import { Controller, Delete, HttpCode, Patch, Post, Put, Req, UploadedFile } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  avatarPresetSchema,
  changeEmailSchema,
  changePasswordSchema,
  confirmEmailSchema,
  deleteAccountSchema,
  presetAvatarUrl,
  updateProfileSchema,
  type AvatarPresetInput,
  type ChangeEmailInput,
  type ChangePasswordInput,
  type ConfirmEmailInput,
  type DeleteAccountInput,
  type UpdateProfileInput,
} from '@keepay/shared';
import type { Request } from 'express';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { profileResult, sessionResult } from '../../common/openapi/responses';
import { ApiNoContent, ApiResult, RequireAuth, ZodBody } from '../../common/openapi/zod-openapi';
import { AuthService } from '../auth/auth.service';
import { FileStorage } from '../uploads/file-storage';
import { ImageUpload, publicFileUrl, requireImage } from '../uploads/image-upload';
import { AccountService } from './account.service';

/** Các thao tác hỏi mật khẩu: chặn việc cầm máy đang đăng nhập rồi dò mật khẩu. */
const PasswordThrottle = () => Throttle({ default: { ttl: 15 * 60_000, limit: 10 } });

@ApiTags('Tài khoản')
@Controller('users/me')
@RequireAuth()
export class AccountController {
  constructor(
    private readonly account: AccountService,
    private readonly auth: AuthService,
    private readonly storage: FileStorage,
  ) {}

  @Patch()
  @ApiResult('Đổi tên hiển thị', 200, profileResult)
  update(
    @CurrentUser() user: AuthUser,
    @ZodBody(updateProfileSchema, { displayName: 'Minh Anh' }) body: UpdateProfileInput,
  ) {
    return this.account.updateProfile(user.id, body);
  }

  @Post('avatar')
  @HttpCode(200)
  @ApiResult('Đổi ảnh đại diện (JPEG, PNG, WebP, tối đa 5 MB)', 200, profileResult)
  @ImageUpload()
  async setAvatar(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() req: Request,
  ) {
    const { data, ext } = requireImage(file);
    const url = publicFileUrl(req, await this.storage.save('avatars', data, ext));
    return this.account.setAvatar(user.id, url);
  }

  @Put('avatar/preset')
  @ApiResult('Dùng avatar có sẵn trong app', 200, profileResult)
  setAvatarPreset(
    @CurrentUser() user: AuthUser,
    @ZodBody(avatarPresetSchema, { preset: 'tam-01' }) body: AvatarPresetInput,
  ) {
    return this.account.setAvatar(user.id, presetAvatarUrl(body.preset));
  }

  @Delete('avatar')
  @ApiResult('Bỏ ảnh đại diện', 200, profileResult)
  removeAvatar(@CurrentUser() user: AuthUser) {
    return this.account.setAvatar(user.id, null);
  }

  @PasswordThrottle()
  @Post('password')
  @HttpCode(200)
  @ApiResult('Đổi mật khẩu; các máy khác bị đăng xuất', 200, sessionResult)
  changePassword(
    @CurrentUser() user: AuthUser,
    @ZodBody(changePasswordSchema, { currentPassword: 'matkhau123', newPassword: 'matkhaumoi456' })
    body: ChangePasswordInput,
  ) {
    return this.auth.changePassword(user.id, body);
  }

  @PasswordThrottle()
  @Post('email')
  @HttpCode(204)
  @ApiNoContent('Gửi mã 6 số tới email mới; vừa đăng ký xong thì không cần mật khẩu')
  startEmailChange(
    @CurrentUser() user: AuthUser,
    @ZodBody(changeEmailSchema, { email: 'minhanh@example.com', password: 'matkhau123' })
    body: ChangeEmailInput,
  ) {
    return this.account.startEmailChange(user.id, body);
  }

  @Post('email/confirm')
  @HttpCode(200)
  @ApiResult('Nhập mã để xác nhận email', 200, profileResult)
  confirmEmail(
    @CurrentUser() user: AuthUser,
    @ZodBody(confirmEmailSchema, { code: '123456' }) body: ConfirmEmailInput,
  ) {
    return this.account.confirmEmail(user.id, body.code);
  }

  @PasswordThrottle()
  @Post('delete')
  @HttpCode(204)
  @ApiNoContent('Xoá tài khoản; phải trả hết nợ ở mọi nhóm trước')
  deleteAccount(
    @CurrentUser() user: AuthUser,
    @ZodBody(deleteAccountSchema, { password: 'matkhau123' }) body: DeleteAccountInput,
  ) {
    return this.account.deleteAccount(user.id, body.password);
  }
}
