import {
  avatarPresetSchema,
  bankAccountSchema,
  changeEmailSchema,
  confirmEmailSchema,
  updateProfileSchema,
} from '@keepay/shared';
import { parseOrThrow } from '@/core/validation/parseOrThrow';
import type { ProfileRepository } from '../repositories/ProfileRepository';

export class GetProfileUseCase {
  constructor(private readonly repo: ProfileRepository) {}
  execute() {
    return this.repo.get();
  }
}
export class UpdateSettingsUseCase {
  constructor(private readonly repo: ProfileRepository) {}
  execute(input: { notificationsEnabled: boolean }) {
    return this.repo.updateSettings(input);
  }
}
export class RenameUseCase {
  constructor(private readonly repo: ProfileRepository) {}
  async execute(displayName: string) {
    return this.repo.rename(parseOrThrow(updateProfileSchema, { displayName }).displayName);
  }
}
export class SetAvatarUseCase {
  constructor(private readonly repo: ProfileRepository) {}
  execute(localUri: string) {
    return this.repo.setAvatar(localUri);
  }
}
export class SetAvatarPresetUseCase {
  constructor(private readonly repo: ProfileRepository) {}
  async execute(preset: string) {
    return this.repo.setAvatarPreset(parseOrThrow(avatarPresetSchema, { preset }).preset);
  }
}
export class RemoveAvatarUseCase {
  constructor(private readonly repo: ProfileRepository) {}
  execute() {
    return this.repo.removeAvatar();
  }
}
export class StartEmailChangeUseCase {
  constructor(private readonly repo: ProfileRepository) {}
  async execute(raw: { email: string; password?: string }) {
    await this.repo.startEmailChange(parseOrThrow(changeEmailSchema, raw));
  }
}
export class ConfirmEmailUseCase {
  constructor(private readonly repo: ProfileRepository) {}
  async execute(code: string) {
    return this.repo.confirmEmail(parseOrThrow(confirmEmailSchema, { code }).code);
  }
}
export class DeleteAccountUseCase {
  constructor(private readonly repo: ProfileRepository) {}
  execute(password: string) {
    return this.repo.deleteAccount(password);
  }
}
export class SaveBankAccountUseCase {
  constructor(private readonly repo: ProfileRepository) {}
  execute(raw: { bankBin: string; accountNumber: string; accountHolder: string }) {
    return this.repo.saveBankAccount(
      parseOrThrow(bankAccountSchema, {
        bankBin: raw.bankBin.trim(),
        accountNumber: raw.accountNumber.replace(/\s/g, ''),
        accountHolder: raw.accountHolder.trim().toUpperCase(),
      }),
    );
  }
}
