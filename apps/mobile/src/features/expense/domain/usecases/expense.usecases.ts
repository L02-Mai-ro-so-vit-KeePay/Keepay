import { createExpenseSchema, splitByPercent, splitEqually } from '@keepay/shared';
import { AppError } from '@/core/error/AppError';
import { parseOrThrow } from '@/core/validation/parseOrThrow';
import type { ExpenseRepository } from '../repositories/ExpenseRepository';

export type SplitSpec =
  | { type: 'equal'; userIds: string[] }
  | { type: 'custom'; splits: { userId: string; amount: number }[] }
  | { type: 'percent'; parts: { userId: string; percent: number }[] };

/** Số người thực sự có phần trong khoản chi. */
export function peopleIn(split: SplitSpec): number {
  if (split.type === 'equal') return split.userIds.length;
  if (split.type === 'percent') return split.parts.filter((p) => p.percent > 0).length;
  return split.splits.filter((s) => s.amount > 0).length;
}

export interface CreateExpenseCommand {
  groupId: string;
  description: string;
  amount: number;
  paidById: string;
  split: SplitSpec;
  billImageUrl?: string;
}

/** Tính phần từng người rồi validate theo contract; tạo và sửa khoản chi dùng chung. */
function toInput(cmd: CreateExpenseCommand) {
  const splits =
    cmd.split.type === 'equal'
      ? equalSplit(cmd.amount, cmd.split.userIds)
      : cmd.split.type === 'percent'
        ? percentSplit(cmd.amount, cmd.split.parts)
        : cmd.split.splits.filter((s) => s.amount > 0);
  return parseOrThrow(createExpenseSchema, {
    description: cmd.description.trim(),
    amount: cmd.amount,
    paidById: cmd.paidById,
    splits,
    billImageUrl: cmd.billImageUrl,
  });
}

function percentSplit(amount: number, parts: { userId: string; percent: number }[]) {
  const used = parts.filter((p) => p.percent > 0);
  const sum = used.reduce((s, p) => s + p.percent, 0);
  if (Math.abs(sum - 100) > 1e-9)
    throw new AppError(`Tổng phần trăm đang là ${sum}%, cần đúng 100%`);
  return splitByPercent(amount, used);
}

function equalSplit(amount: number, userIds: string[]) {
  if (userIds.length === 0) throw new AppError('Chọn ít nhất 1 người chia tiền');
  try {
    return splitEqually(amount, userIds);
  } catch {
    throw new AppError('Số tiền không hợp lệ');
  }
}

export class CreateExpenseUseCase {
  constructor(private readonly repo: ExpenseRepository) {}
  execute(cmd: CreateExpenseCommand) {
    return this.repo.create(cmd.groupId, toInput(cmd));
  }
}

export class UpdateExpenseUseCase {
  constructor(private readonly repo: ExpenseRepository) {}
  execute(expenseId: string, cmd: CreateExpenseCommand) {
    return this.repo.update(cmd.groupId, expenseId, toInput(cmd));
  }
}

export class DeleteExpenseUseCase {
  constructor(private readonly repo: ExpenseRepository) {}
  async execute(groupId: string, expenseId: string) {
    await this.repo.remove(groupId, expenseId);
    return true;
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
