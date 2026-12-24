import { describe, expect, it } from 'vitest';
import type { Summary } from '../entities/Summary';
import { GetSummaryUseCase, greetingFor, pendingCount } from './summary.usecases';

describe('greetingFor', () => {
  it.each([
    [7, 'Chào buổi sáng,'],
    [12, 'Chào buổi trưa,'],
    [15, 'Chào buổi chiều,'],
    [21, 'Chào buổi tối,'],
  ])('%i giờ -> %s', (hour, text) => {
    expect(greetingFor(hour)).toBe(text);
  });
});

it('pendingCount gộp việc cần xác nhận và việc cần trả', async () => {
  const summary = { actions: { toConfirm: [{}], toPay: [{}, {}] } } as unknown as Summary;
  expect(pendingCount(await new GetSummaryUseCase({ get: async () => summary }).execute())).toBe(3);
});
