import { createExpenseSchema, splitByPercent, splitEqually } from '@keepay/shared';
import { AppError } from '@/core/error/AppError';
import { parseOrThrow } from '@/core/validation/parseOrThrow';
import type { ExpenseRepository } from '../repositories/ExpenseRepository';

export type SplitSpec =
  | { type: 'equal'; userIds: string[] }
  | { type: 'custom'; splits: { userId: string; amount: number }[] }
  | { type: 'percent'; parts: { userId: string; percent: number }[] };

export interface CreateExpenseCommand {
  groupId: string;
  description: string;
  amount: number;
  paidById: string;
  split: SplitSpec;
  billImageUrl?: string;
}

export class CreateExpenseUseCase {
  constructor(private readonly repo: ExpenseRepository) {}

  execute(cmd: CreateExpenseCommand) {
    const splits =
      cmd.split.type === 'equal'
        ? this.equalSplit(cmd.amount, cmd.split.userIds)
        : cmd.split.type === 'percent'
          ? this.percentSplit(cmd.amount, cmd.split.parts)
          : cmd.split.splits.filter((s) => s.amount > 0);
    const input = parseOrThrow(createExpenseSchema, {
      description: cmd.description.trim(),
      amount: cmd.amount,
      paidById: cmd.paidById,
      splits,
      billImageUrl: cmd.billImageUrl,
    });
    return this.repo.create(cmd.groupId, input);
  }

  private percentSplit(amount: number, parts: { userId: string; percent: number }[]) {
    const used = parts.filter((p) => p.percent > 0);
    const sum = used.reduce((s, p) => s + p.percent, 0);
    if (Math.abs(sum - 100) > 1e-9)
      throw new AppError(`Tổng phần trăm đang là ${sum}%, cần đúng 100%`);
    return splitByPercent(amount, used);
  }

  private equalSplit(amount: number, userIds: string[]) {
    if (userIds.length === 0) throw new AppError('Chọn ít nhất 1 người chia tiền');
    try {
      return splitEqually(amount, userIds);
    } catch {
      throw new AppError('Số tiền không hợp lệ');
    }
  }
}

export class GetExpenseUseCase {
  constructor(private readonly repo: ExpenseRepository) {}
  execute(groupId: string, expenseId: string) {
    return this.repo.get(groupId, expenseId);
  }
}

export class UploadBillUseCase {
  constructor(private readonly repo: ExpenseRepository) {}
  execute(localUri: string) {
    return this.repo.uploadBill(localUri);
  }
}

export class ListExpensesUseCase {
  constructor(private readonly repo: ExpenseRepository) {}
  execute(groupId: string) {
    return this.repo.list(groupId);
  }
}
