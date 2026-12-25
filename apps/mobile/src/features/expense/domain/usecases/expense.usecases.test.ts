import { describe, expect, it, vi } from 'vitest';
import { AppError } from '@/core/error/AppError';
import type { ExpenseRepository } from '../repositories/ExpenseRepository';
import {
  CreateExpenseUseCase,
  DeleteExpenseUseCase,
  GetExpenseUseCase,
  ListExpensesUseCase,
  peopleIn,
  UpdateExpenseUseCase,
  UploadBillUseCase,
} from './expense.usecases';

function fakeRepo() {
  const create = vi.fn(async (groupId: string, input: unknown) => ({
    id: 'e1',
    groupId,
    ...(input as object),
  }));
  return { repo: { create, list: vi.fn() } as unknown as ExpenseRepository, create };
}

describe('CreateExpenseUseCase', () => {
  it('chia đều và gửi đúng request lên repository', async () => {
    const { repo, create } = fakeRepo();
    await new CreateExpenseUseCase(repo).execute({
      groupId: 'g1',
      description: '  Ăn tối  ',
      amount: 100,
      paidById: 'a',
      split: { type: 'equal', userIds: ['a', 'b', 'c'] },
    });
    expect(create).toHaveBeenCalledWith('g1', {
      description: 'Ăn tối',
      amount: 100,
      paidById: 'a',
      splits: [
        { userId: 'a', amount: 34 },
        { userId: 'b', amount: 33 },
        { userId: 'c', amount: 33 },
      ],
      billImageUrl: undefined,
    });
  });

  it('báo lỗi tiếng Việt khi không chọn ai để chia', async () => {
    const { repo, create } = fakeRepo();
    const uc = new CreateExpenseUseCase(repo);
    expect(() =>
      uc.execute({
        groupId: 'g',
        description: 'x',
        amount: 10,
        paidById: 'a',
        split: { type: 'equal', userIds: [] },
      }),
    ).toThrowError('Chọn ít nhất 1 người chia tiền');
    expect(create).not.toHaveBeenCalled();
  });

  it('từ chối số tiền không hợp lệ và không gọi API', () => {
    const { repo, create } = fakeRepo();
    const uc = new CreateExpenseUseCase(repo);
    for (const amount of [0, -5, 10.5, NaN]) {
      expect(() =>
        uc.execute({
          groupId: 'g',
          description: 'x',
          amount,
          paidById: 'a',
          split: { type: 'equal', userIds: ['a'] },
        }),
      ).toThrow(AppError);
    }
    expect(create).not.toHaveBeenCalled();
  });

  it('chia tuỳ chỉnh: tổng phải khớp tổng tiền', () => {
    const { repo } = fakeRepo();
    expect(() =>
      new CreateExpenseUseCase(repo).execute({
        groupId: 'g',
        description: 'x',
        amount: 100,
        paidById: 'a',
        split: {
          type: 'custom',
          splits: [
            { userId: 'a', amount: 60 },
            { userId: 'b', amount: 30 },
          ],
        },
      }),
    ).toThrowError(/Tổng các khoản chia/);
  });
});

describe('CreateExpenseUseCase - chia theo %', () => {
  it('chia theo phần trăm, bỏ người 0%', async () => {
    const { repo, create } = fakeRepo();
    await new CreateExpenseUseCase(repo).execute({
      groupId: 'g1',
      description: 'Lẩu',
      amount: 1000,
      paidById: 'a',
      split: {
        type: 'percent',
        parts: [
          { userId: 'a', percent: 50 },
          { userId: 'b', percent: 50 },
          { userId: 'c', percent: 0 },
        ],
      },
    });
    expect(create).toHaveBeenCalledWith(
      'g1',
      expect.objectContaining({
        splits: [
          { userId: 'a', amount: 500 },
          { userId: 'b', amount: 500 },
        ],
      }),
    );
  });
  it('tổng khác 100%: AppError nêu rõ tổng hiện tại', () => {
    const { repo, create } = fakeRepo();
    expect(() =>
      new CreateExpenseUseCase(repo).execute({
        groupId: 'g1',
        description: 'x',
        amount: 1000,
        paidById: 'a',
        split: { type: 'percent', parts: [{ userId: 'a', percent: 90 }] },
      }),
    ).toThrow('Tổng phần trăm đang là 90%, cần đúng 100%');
    expect(create).not.toHaveBeenCalled();
  });
});

describe('UpdateExpenseUseCase', () => {
  const cmd = {
    groupId: 'g1',
    description: ' Bún bò ',
    amount: 100,
    paidById: 'a',
    split: { type: 'equal' as const, userIds: ['a', 'b'] },
  };
  it('gửi đúng khoản chi, tính lại phần từng người', async () => {
    const update = vi.fn();
    await new UpdateExpenseUseCase({ update } as unknown as ExpenseRepository).execute('e1', cmd);
    expect(update).toHaveBeenCalledWith('g1', 'e1', {
      description: 'Bún bò',
      amount: 100,
      paidById: 'a',
      splits: [
        { userId: 'a', amount: 50 },
        { userId: 'b', amount: 50 },
      ],
      billImageUrl: undefined,
    });
  });
  it('dữ liệu sai thì không gọi API', () => {
    const update = vi.fn();
    const uc = new UpdateExpenseUseCase({ update } as unknown as ExpenseRepository);
    expect(() => uc.execute('e1', { ...cmd, amount: 0 })).toThrow(AppError);
    expect(update).not.toHaveBeenCalled();
  });
});

it('xem, xoá, tải ảnh: đúng nhóm, đúng khoản chi', async () => {
  const fns = {
    get: vi.fn(async () => 'khoản chi'),
    list: vi.fn(async () => ['khoản chi']),
    remove: vi.fn(async () => {}),
    uploadBill: vi.fn(async () => 'https://anh'),
  };
  const repo = fns as unknown as ExpenseRepository;
  expect(await new GetExpenseUseCase(repo).execute('g1', 'e1')).toBe('khoản chi');
  expect(fns.get).toHaveBeenCalledWith('g1', 'e1');
  expect(await new ListExpensesUseCase(repo).execute('g1')).toEqual(['khoản chi']);
  expect(fns.list).toHaveBeenCalledWith('g1');
  expect(await new DeleteExpenseUseCase(repo).execute('g1', 'e1')).toBe(true);
  expect(fns.remove).toHaveBeenCalledWith('g1', 'e1');
  expect(await new UploadBillUseCase(repo).execute('file:///bill.jpg')).toBe('https://anh');
  expect(fns.uploadBill).toHaveBeenCalledWith('file:///bill.jpg');
});

it('peopleIn: không đếm người có phần bằng 0', () => {
  const none = { userId: 'b', amount: 0, percent: 0 };
  expect(peopleIn({ type: 'equal', userIds: ['a', 'b'] })).toBe(2);
  expect(peopleIn({ type: 'custom', splits: [{ userId: 'a', amount: 100 }, none] })).toBe(1);
  expect(peopleIn({ type: 'percent', parts: [{ userId: 'a', percent: 100 }, none] })).toBe(1);
});
