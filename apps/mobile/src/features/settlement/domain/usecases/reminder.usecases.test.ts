import { expect, it, vi } from 'vitest';
import type { SettlementRepository } from '../repositories/SettlementRepository';
import { SendReminderUseCase } from './reminder.usecases';

it('SendReminderUseCase gửi đúng người nợ và khoản chi', async () => {
  const repo = { sendReminder: vi.fn(async () => {}) };
  const send = new SendReminderUseCase(repo as unknown as SettlementRepository);
  expect(await send.execute('g', 'b', 'e')).toBe(true);
  expect(repo.sendReminder).toHaveBeenCalledWith('g', { debtorId: 'b', expenseId: 'e' });
});
