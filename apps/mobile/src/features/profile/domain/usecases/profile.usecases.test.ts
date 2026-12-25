import { describe, expect, it, vi } from 'vitest';
import { AppError } from '@/core/error/AppError';
import type { ProfileRepository } from '../repositories/ProfileRepository';
import {
  ConfirmEmailUseCase,
  DeleteAccountUseCase,
  GetProfileUseCase,
  RemoveAvatarUseCase,
  RenameUseCase,
  SaveBankAccountUseCase,
  SetAvatarPresetUseCase,
  SetAvatarUseCase,
  StartEmailChangeUseCase,
  UpdateSettingsUseCase,
} from './profile.usecases';

describe('SaveBankAccountUseCase', () => {
  const repo = () =>
    ({ get: vi.fn(), saveBankAccount: vi.fn(async () => {}) }) as unknown as ProfileRepository & {
      saveBankAccount: ReturnType<typeof vi.fn>;
    };

  it('chuẩn hoá dữ liệu: bỏ khoảng trắng số TK, viết hoa tên chủ TK', async () => {
    const r = repo();
    await new SaveBankAccountUseCase(r).execute({
      bankBin: '970436',
      accountNumber: '0123 456 789',
      accountHolder: ' nguyen van a ',
    });
    expect(r.saveBankAccount).toHaveBeenCalledWith({
      bankBin: '970436',
      accountNumber: '0123456789',
      accountHolder: 'NGUYEN VAN A',
    });
  });
  it('từ chối BIN sai', () => {
    const r = repo();
    expect(() =>
      new SaveBankAccountUseCase(r).execute({
        bankBin: '12',
        accountNumber: '1',
        accountHolder: 'A',
      }),
    ).toThrow();
    expect(r.saveBankAccount).not.toHaveBeenCalled();
  });
});

describe('tài khoản', () => {
  const fake = () => {
    const fns = {
      get: vi.fn(async () => 'hồ sơ'),
      updateSettings: vi.fn(async () => {}),
      rename: vi.fn(async () => {}),
      setAvatar: vi.fn(async () => {}),
      setAvatarPreset: vi.fn(async () => {}),
      removeAvatar: vi.fn(async () => {}),
      startEmailChange: vi.fn(async () => {}),
      confirmEmail: vi.fn(async () => {}),
      deleteAccount: vi.fn(async () => {}),
    };
    return { fns, repo: fns as unknown as ProfileRepository };
  };

  it('đổi tên: bỏ khoảng trắng thừa, chặn tên trống', async () => {
    const { fns, repo } = fake();
    await new RenameUseCase(repo).execute('  An Nguyễn ');
    expect(fns.rename.mock.calls).toEqual([['An Nguyễn']]);
    await expect(new RenameUseCase(repo).execute('   ')).rejects.toThrow(AppError);
    expect(fns.rename).toHaveBeenCalledOnce();
  });

  it('thêm email: chặn email sai và mật khẩu trống trước khi gọi API', async () => {
    const { fns, repo } = fake();
    const start = new StartEmailChangeUseCase(repo);
    await expect(start.execute({ email: 'khong-phai-email', password: 'pw' })).rejects.toThrow(
      AppError,
    );
    await expect(start.execute({ email: 'an@example.com', password: '' })).rejects.toThrow(
      AppError,
    );
    expect(fns.startEmailChange).not.toHaveBeenCalled();
    await start.execute({ email: 'an@example.com' });
    expect(fns.startEmailChange).toHaveBeenLastCalledWith({ email: 'an@example.com' });
    await start.execute({ email: 'an@example.com', password: 'pw' });
    expect(fns.startEmailChange).toHaveBeenCalledWith({ email: 'an@example.com', password: 'pw' });
  });

  it('xác nhận email: chỉ gửi mã đủ 6 chữ số', async () => {
    const { fns, repo } = fake();
    await expect(new ConfirmEmailUseCase(repo).execute('123')).rejects.toThrow('Mã gồm 6 chữ số');
    expect(fns.confirmEmail).not.toHaveBeenCalled();
    await new ConfirmEmailUseCase(repo).execute('012345');
    expect(fns.confirmEmail).toHaveBeenCalledWith('012345');
  });

  it('ảnh, cài đặt, xoá tài khoản: truyền đúng dữ liệu', async () => {
    const { fns, repo } = fake();
    expect(await new GetProfileUseCase(repo).execute()).toBe('hồ sơ');
    await new UpdateSettingsUseCase(repo).execute({ notificationsEnabled: false });
    expect(fns.updateSettings).toHaveBeenCalledWith({ notificationsEnabled: false });
    await new SetAvatarUseCase(repo).execute('file:///anh.jpg');
    expect(fns.setAvatar).toHaveBeenCalledWith('file:///anh.jpg');
    await new SetAvatarPresetUseCase(repo).execute('tam-01');
    expect(fns.setAvatarPreset).toHaveBeenCalledWith('tam-01');
    await expect(new SetAvatarPresetUseCase(repo).execute('la-01')).rejects.toThrow();
    await new RemoveAvatarUseCase(repo).execute();
    expect(fns.removeAvatar).toHaveBeenCalledOnce();
    await new DeleteAccountUseCase(repo).execute('pw');
    expect(fns.deleteAccount).toHaveBeenCalledWith('pw');
  });
});
