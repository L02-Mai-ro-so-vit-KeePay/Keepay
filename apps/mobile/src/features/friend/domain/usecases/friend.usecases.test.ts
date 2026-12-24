import { describe, expect, it, vi } from 'vitest';
import { AppError } from '@/core/error/AppError';
import type { FriendRepository } from '../repositories/FriendRepository';
import { AcceptInviteUseCase, AddFriendByPhoneUseCase } from './friend.usecases';

const friend = { id: 'f1', displayName: 'Mai', phone: '0901234567', avatarUrl: null };
const repo = (): FriendRepository => ({
  list: vi.fn(async () => [friend]),
  addByPhone: vi.fn(async () => friend),
  acceptInvite: vi.fn(async () => friend),
});

describe('AddFriendByPhoneUseCase', () => {
  it('chuẩn hoá số trước khi gọi API', async () => {
    const r = repo();
    await new AddFriendByPhoneUseCase(r).execute('+84 901 234 567');
    expect(r.addByPhone).toHaveBeenCalledWith('0901234567');
  });
  it('số sai: AppError, không gọi API', () => {
    const r = repo();
    expect(() => new AddFriendByPhoneUseCase(r).execute('123')).toThrow(AppError);
    expect(r.addByPhone).not.toHaveBeenCalled();
  });
});

describe('AcceptInviteUseCase', () => {
  it('đọc mã từ link mời', async () => {
    const r = repo();
    await new AcceptInviteUseCase(r).execute('keepay://invite/ab12cd34');
    expect(r.acceptInvite).toHaveBeenCalledWith('AB12CD34');
  });
  it('QR lạ: AppError, không gọi API', () => {
    const r = repo();
    expect(() => new AcceptInviteUseCase(r).execute('https://bank.vn/pay')).toThrow(AppError);
    expect(r.acceptInvite).not.toHaveBeenCalled();
  });
});
