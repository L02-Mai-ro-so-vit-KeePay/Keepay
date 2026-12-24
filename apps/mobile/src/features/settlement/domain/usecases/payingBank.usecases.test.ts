import { expect, it, vi } from 'vitest';
import type { ProfileRepository } from '@/features/profile/domain/repositories/ProfileRepository';
import { GetPayingBankUseCase, SavePayingBankUseCase } from './payingBank.usecases';

const pick = (saved: string | null, own: string | null) =>
  new GetPayingBankUseCase({ get: async () => saved, save: async () => {} }, {
    get: async () => ({ bankAccount: own ? { bankBin: own } : null }),
  } as unknown as ProfileRepository).execute();

it('ưu tiên ngân hàng đã chọn lần trước', async () => {
  expect(await pick('970422', '970436')).toBe('970422');
});

it('lần đầu thì gợi ý ngân hàng của tài khoản nhận tiền', async () => {
  expect(await pick(null, '970436')).toBe('970436');
});

it('không gợi ý ngân hàng không có link mở app', async () => {
  expect(await pick(null, '971025')).toBeNull();
  expect(await pick('123456', null)).toBeNull();
});

it('nhớ ngân hàng vừa chọn', async () => {
  const save = vi.fn(async () => {});
  await new SavePayingBankUseCase({ get: async () => null, save }).execute('970422');
  expect(save).toHaveBeenCalledWith('970422');
});
