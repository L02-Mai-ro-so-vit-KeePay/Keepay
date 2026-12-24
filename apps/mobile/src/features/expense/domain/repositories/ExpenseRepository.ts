import type { CreateExpenseInput } from '@keepay/shared';
import type { Expense } from '../entities/Expense';

export interface ExpenseRepository {
  create(groupId: string, input: CreateExpenseInput): Promise<Expense>;
  update(groupId: string, expenseId: string, input: CreateExpenseInput): Promise<Expense>;
  remove(groupId: string, expenseId: string): Promise<void>;
  list(groupId: string): Promise<Expense[]>;
  get(groupId: string, expenseId: string): Promise<Expense>;
  /** Tải ảnh (đã nén) lên server, trả về URL công khai. */
  uploadBill(localUri: string): Promise<string>;
}
