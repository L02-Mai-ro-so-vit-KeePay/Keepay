import { expect, it, vi } from 'vitest';
import type { SettlementRepository } from '../repositories/SettlementRepository';
import { FindDebtLinkUseCase } from './debtLink.usecases';

it('FindDebtLinkUseCase chỉ lấy link của đúng người nợ', async () => {
  const link = (debtorId: string) => ({ debtorId, url: `u/${debtorId}`, expiresAt: '' });
  const repo = { debtLinks: vi.fn(async () => [link('a'), link('b')]) };
  const find = new FindDebtLinkUseCase(repo as unknown as SettlementRepository);
  expect((await find.execute('g', 'b'))?.url).toBe('u/b');
  expect(await find.execute('g', 'c')).toBeNull();
});
