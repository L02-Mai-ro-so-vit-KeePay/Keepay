import { expect, it, vi } from 'vitest';
import type { SettlementRepository } from '../repositories/SettlementRepository';
import {
  CreateDebtLinkUseCase,
  FindDebtLinkUseCase,
  RemoveDebtLinkUseCase,
} from './debtLink.usecases';

it('FindDebtLinkUseCase chỉ lấy link của đúng người nợ', async () => {
  const link = (debtorId: string) => ({ debtorId, url: `u/${debtorId}`, expiresAt: '' });
  const repo = { debtLinks: vi.fn(async () => [link('a'), link('b')]) };
  const find = new FindDebtLinkUseCase(repo as unknown as SettlementRepository);
  expect((await find.execute('g', 'b'))?.url).toBe('u/b');
  expect(await find.execute('g', 'c')).toBeNull();
});

it('tạo và tắt link đúng nhóm, đúng người nợ', async () => {
  const fns = { createDebtLink: vi.fn(async () => 'link'), removeDebtLink: vi.fn(async () => {}) };
  const repo = fns as unknown as SettlementRepository;
  expect(await new CreateDebtLinkUseCase(repo).execute('g', 'b')).toBe('link');
  expect(fns.createDebtLink).toHaveBeenCalledWith('g', 'b');
  expect(await new RemoveDebtLinkUseCase(repo).execute('g', 'b')).toBe(true);
  expect(fns.removeDebtLink).toHaveBeenCalledWith('g', 'b');
});
