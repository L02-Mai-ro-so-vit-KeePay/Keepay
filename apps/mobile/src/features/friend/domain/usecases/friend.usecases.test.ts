import { describe, expect, it, vi } from 'vitest';
import { AppError } from '@/core/error/AppError';
import type { Candidate } from '../entities/FriendRequest';
import type { FriendRepository } from '../repositories/FriendRepository';
import { FindByInviteUseCase, FindByPhoneUseCase, readInviteCode } from './friend.usecases';

const candidate: Candidate = { id: 'f1', displayName: 'Mai', avatarUrl: null, relation: 'none' };
const repo = () => {
  const lookup = vi.fn(async () => candidate);
  const sendRequest = vi.fn(async () => candidate);
  return { lookup, sendRequest } as unknown as FriendRepository;
};

describe('FindByPhoneUseCase', () => {
  it('chuẩn hoá số, chỉ tìm chứ không gửi lời mời', async () => {
    const r = repo();
    const found = await new FindByPhoneUseCase(r).execute('+84 901 234 567');
    expect(found).toEqual({ target: { phone: '0901234567' }, candidate });
    expect(r.lookup).toHaveBeenCalledWith({ phone: '0901234567' });
    expect(r.sendRequest).not.toHaveBeenCalled();
  });
  it('số sai: AppError, không gọi API', async () => {
    const r = repo();
    await expect(new FindByPhoneUseCase(r).execute('123')).rejects.toThrow(AppError);
    expect(r.lookup).not.toHaveBeenCalled();
  });
});

describe('FindByInviteUseCase', () => {
  it('đọc mã từ link mời, chỉ tìm chứ không gửi lời mời', async () => {
    const r = repo();
    const found = await new FindByInviteUseCase(r).execute('keepay://invite/ab12cd34');
    expect(found.target).toEqual({ code: 'AB12CD34' });
    expect(r.sendRequest).not.toHaveBeenCalled();
  });
  it('QR lạ: AppError', () => {
    expect(() => readInviteCode('https://bank.vn/pay')).toThrow(AppError);
  });
});
